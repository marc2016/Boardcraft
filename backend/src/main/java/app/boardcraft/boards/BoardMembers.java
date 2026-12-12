package app.boardcraft.boards;

import java.time.Clock;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import app.boardcraft.accounts.Account;
import app.boardcraft.accounts.AccountRepository;
import app.boardcraft.web.ApiException;

import static app.boardcraft.boards.Sql.timestamp;

/** Who is on a board, and with which role. */
@Service
public class BoardMembers {

    /** A member; {@code picture} is the address of their profile picture or null. */
    public record Member(UUID id, String name, String email, Role role, String picture) {
    }

    private final JdbcClient jdbc;

    private final BoardAccess access;

    private final AccountRepository accounts;

    private final Clock clock;

    private final ApplicationEventPublisher events;

    BoardMembers(JdbcClient jdbc, BoardAccess access, AccountRepository accounts, Clock clock,
            ApplicationEventPublisher events) {
        this.jdbc = jdbc;
        this.access = access;
        this.accounts = accounts;
        this.clock = clock;
        this.events = events;
    }

    /** The members of a board the caller may see: the owner first, then by name. */
    public List<Member> of(UUID boardId) {
        return this.jdbc.sql("""
                SELECT a.id, a.display_name, a.email, m.role, a.picture_updated_at
                FROM board_members m JOIN accounts a ON a.id = m.account_id
                WHERE m.board_id = ?
                ORDER BY (m.role = 'owner') DESC, lower(a.display_name), a.id
                """)
            .param(boardId)
            .query((rs, row) -> {
                UUID id = rs.getObject("id", UUID.class);
                java.sql.Timestamp picture = rs.getTimestamp("picture_updated_at");
                return new Member(id, rs.getString("display_name"), rs.getString("email"),
                        Role.of(rs.getString("role")),
                        Account.pictureOf(id, picture == null ? null : picture.toInstant()));
            })
            .list();
    }

    /** A registered person the owner may add, and whether they are on the board already. */
    public record Candidate(UUID id, String name, String email, boolean member) {
    }

    /** The shortest search that suggests people: shorter ones would list half the instance. */
    public static final int MIN_SEARCH = 3;

    /** How many people a search suggests at most. */
    public static final int MAX_CANDIDATES = 8;

    /**
     * Registered people whose name or email address contains {@code query}, for the
     * owner of the board: enabled accounts only, the owner left out, best matches
     * first (an address or name that starts with the query before one that only
     * contains it).
     */
    public List<Candidate> candidates(UUID boardId, UUID ownerId, String query) {
        this.access.require(boardId, ownerId, Role.OWNER);
        String needle = query == null ? "" : query.strip().toLowerCase(Locale.ROOT);
        if (needle.length() < MIN_SEARCH) {
            return List.of();
        }
        String pattern = "%" + needle.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
        String start = needle.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
        return this.jdbc.sql("""
                SELECT a.id, a.display_name, a.email, m.account_id IS NOT NULL AS member
                FROM accounts a
                LEFT JOIN board_members m ON m.board_id = ? AND m.account_id = a.id
                WHERE a.disabled_at IS NULL AND a.id <> ?
                  AND (lower(a.email) LIKE ? OR lower(a.display_name) LIKE ?)
                ORDER BY (lower(a.email) LIKE ? OR lower(a.display_name) LIKE ?) DESC,
                         lower(a.display_name), a.email
                LIMIT ?
                """)
            .params(boardId, ownerId, pattern, pattern, start, start, MAX_CANDIDATES)
            .query((rs, row) -> new Candidate(rs.getObject("id", UUID.class), rs.getString("display_name"),
                    rs.getString("email"), rs.getBoolean("member")))
            .list();
    }

    @Transactional
    public Member add(UUID boardId, UUID ownerId, String email, Role role) {
        this.access.require(boardId, ownerId, Role.OWNER);
        Account account = Optional.ofNullable(email)
            .map(String::strip)
            .flatMap(this.accounts::findByEmail)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "no_such_account",
                    "There is no account with this email address."));
        try {
            insert(boardId, account.id(), role);
        }
        catch (DuplicateKeyException ex) {
            throw ApiException.conflict("already_member", "This person is already a member of the board.");
        }
        this.events.publishEvent(new MemberMails.MemberAdded(boardId, account.id(), ownerId, role));
        return new Member(account.id(), account.displayName(), account.email(), role, account.picture());
    }

    @Transactional
    public Member changeRole(UUID boardId, UUID ownerId, UUID memberId, Role role) {
        this.access.require(boardId, ownerId, Role.OWNER);
        Member member = member(boardId, memberId);
        if (member.role() == Role.OWNER) {
            throw ownerIsFixed();
        }
        setRole(boardId, memberId, role);
        this.events.publishEvent(new BoardChanged(boardId));
        return new Member(member.id(), member.name(), member.email(), role, member.picture());
    }

    /**
     * Makes another member the owner. The owner so far becomes an editor.
     */
    @Transactional
    public List<Member> transfer(UUID boardId, UUID ownerId, UUID memberId) {
        this.access.require(boardId, ownerId, Role.OWNER);
        Member member = of(boardId).stream()
            .filter((candidate) -> candidate.id().equals(memberId))
            .findFirst()
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "no_such_member",
                    "This person is not a member of the board."));
        if (member.role() == Role.OWNER) {
            return of(boardId);
        }
        if (this.accounts.findById(memberId).filter((account) -> !account.disabled()).isEmpty()) {
            throw ApiException.conflict("account_disabled", "A disabled account cannot own a board.");
        }
        // In this order: a board has one owner at any moment.
        setRole(boardId, ownerId, Role.EDITOR);
        setRole(boardId, memberId, Role.OWNER);
        this.events.publishEvent(new BoardChanged(boardId));
        return of(boardId);
    }

    /** Removes a member. The owner removes anybody but themself; everybody else only themself. */
    @Transactional
    public void remove(UUID boardId, UUID accountId, UUID memberId) {
        this.access.require(boardId, accountId, memberId.equals(accountId) ? Role.VIEWER : Role.OWNER);
        if (member(boardId, memberId).role() == Role.OWNER) {
            throw ownerIsFixed();
        }
        this.jdbc.sql("DELETE FROM board_members WHERE board_id = ? AND account_id = ?")
            .params(boardId, memberId)
            .update();
        // Their parked cursor leaves with them; the people on the board learn of it through the event.
        this.jdbc.sql("DELETE FROM element_parkings WHERE board_id = ? AND account_id = ?")
            .params(boardId, memberId)
            .update();
        this.events.publishEvent(new BoardChanged(boardId));
    }

    Optional<Role> roleOf(UUID boardId, UUID accountId) {
        return this.jdbc.sql("SELECT role FROM board_members WHERE board_id = ? AND account_id = ?")
            .params(boardId, accountId)
            .query(String.class)
            .optional()
            .map(Role::of);
    }

    void insert(UUID boardId, UUID accountId, Role role) {
        this.jdbc.sql("INSERT INTO board_members (board_id, account_id, role, added_at) VALUES (?, ?, ?, ?)")
            .params(boardId, accountId, role.key(), timestamp(this.clock.instant()))
            .update();
    }

    void setRole(UUID boardId, UUID accountId, Role role) {
        this.jdbc.sql("UPDATE board_members SET role = ? WHERE board_id = ? AND account_id = ?")
            .params(role.key(), boardId, accountId)
            .update();
    }

    private Member member(UUID boardId, UUID memberId) {
        return of(boardId).stream()
            .filter((member) -> member.id().equals(memberId))
            .findFirst()
            .orElseThrow(ApiException::notFound);
    }

    private static ApiException ownerIsFixed() {
        return ApiException.conflict("owner_is_fixed", "The owner of a board cannot be changed or removed.");
    }
}
