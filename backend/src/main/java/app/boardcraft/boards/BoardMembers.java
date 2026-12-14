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

    /**
     * A member; {@code picture} is the address of their profile picture or null.
     * {@code viaFolder} and {@code viaFolderName} name the shared folder they are a
     * member through, and are null for a membership given on the board.
     */
    public record Member(UUID id, String name, String email, Role role, String picture, UUID viaFolder,
            String viaFolderName) {

        Member(UUID id, String name, String email, Role role, String picture) {
            this(id, name, email, role, picture, null, null);
        }
    }

    private final JdbcClient jdbc;

    private final BoardAccess access;

    private final AccountRepository accounts;

    private final Clock clock;

    private final ApplicationEventPublisher events;

    private final FolderShares shares;

    BoardMembers(JdbcClient jdbc, BoardAccess access, AccountRepository accounts, Clock clock,
            ApplicationEventPublisher events, FolderShares shares) {
        this.jdbc = jdbc;
        this.access = access;
        this.accounts = accounts;
        this.clock = clock;
        this.events = events;
        this.shares = shares;
    }

    /** The members of a board the caller may see: the owner first, then by name. */
    public List<Member> of(UUID boardId) {
        return this.jdbc.sql("""
                SELECT a.id, a.display_name, a.email, m.role, a.picture_updated_at, m.via_folder,
                       f.name AS via_folder_name
                FROM board_members m JOIN accounts a ON a.id = m.account_id
                LEFT JOIN folders f ON f.id = m.via_folder
                WHERE m.board_id = ?
                ORDER BY (m.role = 'owner') DESC, lower(a.display_name), a.id
                """)
            .param(boardId)
            .query((rs, row) -> {
                UUID id = rs.getObject("id", UUID.class);
                java.sql.Timestamp picture = rs.getTimestamp("picture_updated_at");
                return new Member(id, rs.getString("display_name"), rs.getString("email"),
                        Role.of(rs.getString("role")),
                        Account.pictureOf(id, picture == null ? null : picture.toInstant()),
                        rs.getObject("via_folder", UUID.class), rs.getString("via_folder_name"));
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
        if (throughFolder(boardId, account.id())) {
            // Added on the board itself: the membership no longer depends on the folder.
            makeDirect(boardId, account.id(), role);
            this.events.publishEvent(new BoardChanged(boardId));
            return new Member(account.id(), account.displayName(), account.email(), role, account.picture());
        }
        try {
            insert(boardId, account.id(), role);
        }
        catch (DuplicateKeyException ex) {
            throw ApiException.conflict("already_member", "This person is already a member of the board.");
        }
        this.events.publishEvent(new MemberMails.MemberAdded(boardId, account.id(), ownerId, role));
        return new Member(account.id(), account.displayName(), account.email(), role, account.picture());
    }

    /**
     * Changes the role of a member between editor and viewer. An owner loses the
     * owner role this way while the board has another owner.
     */
    @Transactional
    public Member changeRole(UUID boardId, UUID ownerId, UUID memberId, Role role) {
        this.access.require(boardId, ownerId, Role.OWNER);
        Member member = member(boardId, memberId);
        if (member.viaFolder() != null) {
            throw managedByFolder();
        }
        if (member.role() == Role.OWNER) {
            requireAnotherOwner(boardId, memberId);
        }
        setRole(boardId, memberId, role);
        if (member.role() == Role.OWNER) {
            // The board no longer follows the folders of the person who owned it.
            this.shares.sync(memberId);
        }
        this.events.publishEvent(new BoardChanged(boardId));
        return new Member(member.id(), member.name(), member.email(), role, member.picture());
    }

    /**
     * Makes another member an owner as well. The owner who does it stays owner: a
     * board may have several.
     */
    @Transactional
    public List<Member> makeOwner(UUID boardId, UUID ownerId, UUID memberId) {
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
        setRole(boardId, memberId, Role.OWNER);
        // The board now follows the shared folders of the new owner it is filed in.
        this.shares.sync(memberId);
        this.events.publishEvent(new BoardChanged(boardId));
        return of(boardId);
    }

    /**
     * Removes a member. An owner removes anybody; everybody else only themself. The
     * last owner of a board can be neither removed nor leave.
     */
    @Transactional
    public void remove(UUID boardId, UUID accountId, UUID memberId) {
        this.access.require(boardId, accountId, memberId.equals(accountId) ? Role.VIEWER : Role.OWNER);
        Member member = member(boardId, memberId);
        if (member.viaFolder() != null) {
            throw managedByFolder();
        }
        if (member.role() == Role.OWNER) {
            requireAnotherOwner(boardId, memberId);
        }
        this.jdbc.sql("DELETE FROM board_members WHERE board_id = ? AND account_id = ?")
            .params(boardId, memberId)
            .update();
        // Their parked cursor leaves with them; the people on the board learn of it through the event.
        this.jdbc.sql("DELETE FROM element_parkings WHERE board_id = ? AND account_id = ?")
            .params(boardId, memberId)
            .update();
        if (member.role() == Role.OWNER) {
            this.shares.sync(memberId);
        }
        // A person a folder with the board is shared with gets it through the folder again.
        syncOwners(boardId);
        this.events.publishEvent(new BoardChanged(boardId));
    }

    /** The owners of a board, the one who has been owner longest first. */
    public List<UUID> owners(UUID boardId) {
        return this.jdbc.sql("""
                SELECT account_id FROM board_members WHERE board_id = ? AND role = 'owner'
                ORDER BY added_at, account_id
                """).param(boardId).query(UUID.class).list();
    }

    /** Brings the memberships through the shared folders of every owner of the board in line. */
    void syncOwners(UUID boardId) {
        owners(boardId).forEach(this.shares::sync);
    }

    /**
     * Refuses to take the owner role from the person when nobody else owns the
     * board. Locks the owners' rows, so that two owners taking the role from each
     * other at the same moment cannot leave the board without one.
     */
    private void requireAnotherOwner(UUID boardId, UUID accountId) {
        List<UUID> owners = this.jdbc.sql("""
                SELECT account_id FROM board_members WHERE board_id = ? AND role = 'owner'
                ORDER BY account_id FOR UPDATE
                """).param(boardId).query(UUID.class).list();
        if (owners.stream().noneMatch((owner) -> !owner.equals(accountId))) {
            throw ApiException.conflict("last_owner",
                    "A board needs an owner. Make someone else an owner first.");
        }
    }

    Optional<Role> roleOf(UUID boardId, UUID accountId) {
        return this.jdbc.sql("SELECT role FROM board_members WHERE board_id = ? AND account_id = ?")
            .params(boardId, accountId)
            .query(String.class)
            .optional()
            .map(Role::of);
    }

    /**
     * Makes the person a member with the role, as a link that invites does: a role
     * they already have is never lowered, and joining on the board itself makes a
     * membership through a folder independent of it.
     * @return the person's role on the board now
     */
    Role join(UUID boardId, UUID accountId, Role role) {
        Role current = roleOf(boardId, accountId).orElse(null);
        if (current == null) {
            insert(boardId, accountId, role);
            return role;
        }
        Role kept = current.atLeast(role) ? current : role;
        if (throughFolder(boardId, accountId)) {
            makeDirect(boardId, accountId, kept);
        }
        else if (kept != current) {
            setRole(boardId, accountId, kept);
        }
        return kept;
    }

    void insert(UUID boardId, UUID accountId, Role role) {
        this.jdbc.sql("INSERT INTO board_members (board_id, account_id, role, added_at) VALUES (?, ?, ?, ?)")
            .params(boardId, accountId, role.key(), timestamp(this.clock.instant()))
            .update();
    }

    /**
     * Sets a member's role. An owner is always a direct member: a member through a
     * folder who becomes the owner no longer depends on the folder and leaves its
     * place to the top level of their overview.
     */
    void setRole(UUID boardId, UUID accountId, Role role) {
        if (role == Role.OWNER) {
            this.jdbc.sql("""
                    UPDATE board_members SET role = 'owner', via_folder = NULL,
                           folder_id = CASE WHEN via_folder IS NULL THEN folder_id END
                    WHERE board_id = ? AND account_id = ?
                    """).params(boardId, accountId).update();
            return;
        }
        this.jdbc.sql("UPDATE board_members SET role = ? WHERE board_id = ? AND account_id = ?")
            .params(role.key(), boardId, accountId)
            .update();
    }

    /** Whether the person is a member of the board only through a shared folder. */
    boolean throughFolder(UUID boardId, UUID accountId) {
        return this.jdbc.sql("SELECT EXISTS (SELECT 1 FROM board_members WHERE board_id = ? AND account_id = ? "
                + "AND via_folder IS NOT NULL)").params(boardId, accountId).query(Boolean.class).single();
    }

    /** Turns a membership through a folder into one given on the board, at the top level of the person's overview. */
    void makeDirect(UUID boardId, UUID accountId, Role role) {
        this.jdbc.sql("""
                UPDATE board_members SET role = ?, via_folder = NULL, folder_id = NULL
                WHERE board_id = ? AND account_id = ?
                """).params(role.key(), boardId, accountId).update();
    }

    private Member member(UUID boardId, UUID memberId) {
        return of(boardId).stream()
            .filter((member) -> member.id().equals(memberId))
            .findFirst()
            .orElseThrow(ApiException::notFound);
    }

    static ApiException managedByFolder() {
        return ApiException.conflict("managed_by_folder",
                "This membership comes from a shared folder. Change it on the folder.");
    }
}
