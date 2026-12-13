package app.boardcraft.boards;

import java.time.Clock;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import app.boardcraft.accounts.Account;
import app.boardcraft.accounts.AccountRepository;
import app.boardcraft.boards.Board.Person;
import app.boardcraft.web.ApiException;

import static app.boardcraft.boards.Sql.timestamp;

/**
 * Folders that their owner shares with other people. Sharing a folder makes the
 * people members of every board the owner owns in it, at any depth: the rows in
 * {@code board_members} carry the shared folder in {@code via_folder}, and
 * {@link #sync} keeps them in step with what the folder holds. A membership given
 * on the board itself always comes first and is never touched here.
 */
@Service
public class FolderShares {

    /** A person a folder is shared with, or its owner (role owner) at the top of the list. */
    public record FolderMember(UUID id, String name, String email, Role role, String picture) {
    }

    /** A folder of somebody else that the person sees because it, or a folder around it, is shared with them. */
    public record SharedFolder(UUID id, String name, UUID parentId, Person owner, Role role) {
    }

    private final JdbcClient jdbc;

    private final AccountRepository accounts;

    private final Clock clock;

    private final ApplicationEventPublisher events;

    FolderShares(JdbcClient jdbc, AccountRepository accounts, Clock clock, ApplicationEventPublisher events) {
        this.jdbc = jdbc;
        this.accounts = accounts;
        this.clock = clock;
        this.events = events;
    }

    // ---- Who a folder is shared with ------------------------------------------------

    /**
     * The owner of the folder and the people it is shared with, owner first, then by
     * name. The folder's owner and the people who see the folder may ask.
     */
    public List<FolderMember> of(UUID folderId, UUID accountId) {
        UUID owner = ownerOf(folderId);
        if (!owner.equals(accountId) && !sees(accountId, folderId)) {
            throw ApiException.notFound();
        }
        return this.jdbc.sql("""
                SELECT a.id, a.display_name, a.email, 'owner' AS role, a.picture_updated_at, 0 AS rank
                FROM accounts a WHERE a.id = ?
                UNION ALL
                SELECT a.id, a.display_name, a.email, fm.role, a.picture_updated_at, 1 AS rank
                FROM folder_members fm JOIN accounts a ON a.id = fm.account_id
                WHERE fm.folder_id = ?
                ORDER BY rank, display_name, id
                """)
            .params(owner, folderId)
            .query((rs, row) -> {
                UUID id = rs.getObject("id", UUID.class);
                java.sql.Timestamp picture = rs.getTimestamp("picture_updated_at");
                return new FolderMember(id, rs.getString("display_name"), rs.getString("email"),
                        Role.of(rs.getString("role")),
                        Account.pictureOf(id, picture == null ? null : picture.toInstant()));
            })
            .list();
    }

    /** Shares one of the owner's folders with the person who has this email address. */
    @Transactional
    public FolderMember add(UUID folderId, UUID ownerId, String email, Role role) {
        requireOwn(folderId, ownerId);
        Account account = Optional.ofNullable(email)
            .map(String::strip)
            .flatMap(this.accounts::findByEmail)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "no_such_account",
                    "There is no account with this email address."));
        if (account.id().equals(ownerId)) {
            throw ApiException.conflict("already_member", "This is your own folder.");
        }
        try {
            this.jdbc.sql("INSERT INTO folder_members (folder_id, account_id, role, added_at) VALUES (?, ?, ?, ?)")
                .params(folderId, account.id(), role.key(), timestamp(this.clock.instant()))
                .update();
        }
        catch (DuplicateKeyException ex) {
            throw ApiException.conflict("already_member", "The folder is already shared with this person.");
        }
        sync(ownerId);
        this.events.publishEvent(new MemberMails.FolderShared(folderId, account.id(), ownerId, role));
        return new FolderMember(account.id(), account.displayName(), account.email(), role, account.picture());
    }

    /**
     * The role the folder itself is shared with the person in, the owner's too, or
     * null. Sharing a folder around it is not counted.
     */
    Role roleOn(UUID folderId, UUID accountId) {
        if (ownerOf(folderId).equals(accountId)) {
            return Role.OWNER;
        }
        return this.jdbc.sql("SELECT role FROM folder_members WHERE folder_id = ? AND account_id = ?")
            .params(folderId, accountId)
            .query(String.class)
            .optional()
            .map(Role::of)
            .orElse(null);
    }

    /**
     * Shares the folder with the person in the role, through an invite link. A role
     * they already have is never lowered, and the owner stays owner.
     */
    @Transactional
    public Role join(UUID folderId, UUID accountId, Role role) {
        UUID owner = ownerOf(folderId);
        Role current = roleOn(folderId, accountId);
        if (current != null && current.atLeast(role)) {
            return current;
        }
        this.jdbc.sql("""
                INSERT INTO folder_members (folder_id, account_id, role, added_at) VALUES (?, ?, ?, ?)
                ON CONFLICT (folder_id, account_id) DO UPDATE SET role = excluded.role
                """).params(folderId, accountId, role.key(), timestamp(this.clock.instant())).update();
        sync(owner);
        return role;
    }

    @Transactional
    public FolderMember changeRole(UUID folderId, UUID ownerId, UUID memberId, Role role) {
        requireOwn(folderId, ownerId);
        FolderMember member = of(folderId, ownerId).stream()
            .filter((candidate) -> candidate.id().equals(memberId) && candidate.role() != Role.OWNER)
            .findFirst()
            .orElseThrow(ApiException::notFound);
        this.jdbc.sql("UPDATE folder_members SET role = ? WHERE folder_id = ? AND account_id = ?")
            .params(role.key(), folderId, memberId)
            .update();
        sync(ownerId);
        return new FolderMember(member.id(), member.name(), member.email(), role, member.picture());
    }

    /** The owner removes anybody the folder is shared with; everybody else only themself (leaving). */
    @Transactional
    public void remove(UUID folderId, UUID accountId, UUID memberId) {
        UUID owner = ownerOf(folderId);
        if (!owner.equals(accountId) && !memberId.equals(accountId)) {
            if (sees(accountId, folderId)) {
                throw ApiException.forbidden("forbidden", "Only the owner of the folder can do this.");
            }
            throw ApiException.notFound();
        }
        int removed = this.jdbc.sql("DELETE FROM folder_members WHERE folder_id = ? AND account_id = ?")
            .params(folderId, memberId)
            .update();
        if (removed == 0) {
            throw ApiException.notFound();
        }
        sync(owner);
    }

    /** Registered people the owner may share the folder with, as for boards. */
    public List<BoardMembers.Candidate> candidates(UUID folderId, UUID ownerId, String query) {
        requireOwn(folderId, ownerId);
        String needle = query == null ? "" : query.strip().toLowerCase(Locale.ROOT);
        if (needle.length() < BoardMembers.MIN_SEARCH) {
            return List.of();
        }
        String escaped = needle.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
        String pattern = "%" + escaped + "%";
        String start = escaped + "%";
        return this.jdbc.sql("""
                SELECT a.id, a.display_name, a.email, fm.account_id IS NOT NULL AS member
                FROM accounts a
                LEFT JOIN folder_members fm ON fm.folder_id = ? AND fm.account_id = a.id
                WHERE a.disabled_at IS NULL AND a.id <> ?
                  AND (lower(a.email) LIKE ? OR lower(a.display_name) LIKE ?)
                ORDER BY (lower(a.email) LIKE ? OR lower(a.display_name) LIKE ?) DESC,
                         lower(a.display_name), a.email
                LIMIT ?
                """)
            .params(folderId, ownerId, pattern, pattern, start, start, BoardMembers.MAX_CANDIDATES)
            .query((rs, row) -> new BoardMembers.Candidate(rs.getObject("id", UUID.class),
                    rs.getString("display_name"), rs.getString("email"), rs.getBoolean("member")))
            .list();
    }

    /** How many people each of the person's own folders is shared with; folders shared with nobody are left out. */
    public Map<UUID, Integer> counts(UUID ownerId) {
        Map<UUID, Integer> counts = new HashMap<>();
        this.jdbc.sql("""
                SELECT fm.folder_id, count(*) AS people FROM folder_members fm
                JOIN folders f ON f.id = fm.folder_id WHERE f.account_id = ? GROUP BY fm.folder_id
                """).param(ownerId).query((rs) -> {
            counts.put(rs.getObject("folder_id", UUID.class), rs.getInt("people"));
        });
        return counts;
    }

    /**
     * The folders of others the person sees: each folder shared with them and every
     * folder inside it. A folder whose parent they do not see lies at their top level.
     */
    public List<SharedFolder> sharedWith(UUID accountId) {
        // The role a folder is seen in is the best one given on it or on a folder around it.
        List<SharedFolder> found = this.jdbc.sql("""
                WITH RECURSIVE seen (id, role, depth) AS (
                    SELECT fm.folder_id, fm.role, 1 FROM folder_members fm WHERE fm.account_id = ?
                    UNION ALL
                    SELECT c.id, s.role, s.depth + 1 FROM folders c JOIN seen s ON c.parent_id = s.id
                    WHERE s.depth < 100
                )
                SELECT f.id, f.name, f.parent_id, a.id AS owner_id, a.display_name AS owner_name,
                       CASE WHEN bool_or(s.role = 'editor') THEN 'editor' ELSE 'viewer' END AS role
                FROM seen s JOIN folders f ON f.id = s.id JOIN accounts a ON a.id = f.account_id
                WHERE f.account_id <> ?
                GROUP BY f.id, f.name, f.parent_id, a.id, a.display_name
                """)
            .params(accountId, accountId)
            .query((rs, row) -> new SharedFolder(rs.getObject("id", UUID.class), rs.getString("name"),
                    rs.getObject("parent_id", UUID.class),
                    new Person(rs.getObject("owner_id", UUID.class), rs.getString("owner_name")),
                    Role.of(rs.getString("role"))))
            .list();
        Set<UUID> ids = new HashSet<>();
        found.forEach((folder) -> ids.add(folder.id()));
        return found.stream()
            .map((folder) -> folder.parentId() == null || ids.contains(folder.parentId()) ? folder
                    : new SharedFolder(folder.id(), folder.name(), null, folder.owner(), folder.role()))
            .sorted((a, b) -> {
                int byName = a.name().toLowerCase(Locale.ROOT).compareTo(b.name().toLowerCase(Locale.ROOT));
                return byName != 0 ? byName : a.id().compareTo(b.id());
            })
            .toList();
    }

    /** The boards that have members through this folder. */
    List<UUID> boardsThrough(UUID folderId) {
        return this.jdbc.sql("SELECT DISTINCT board_id FROM board_members WHERE via_folder = ?")
            .param(folderId)
            .query(UUID.class)
            .list();
    }

    // ---- Keeping board memberships in step ----------------------------------------

    private record Share(UUID folderId, UUID accountId, Role role) {
    }

    private record Key(UUID boardId, UUID accountId) {
    }

    /** A membership through a folder as it is or should be. */
    private record Through(Role role, UUID viaFolder, UUID folderId) {
    }

    /**
     * Brings the memberships through the folders of one owner in line with what the
     * folders hold and who they are shared with, and tells open boards whose members
     * changed. Runs in the caller's transaction.
     */
    public void sync(UUID ownerId) {
        Map<UUID, UUID> parents = new HashMap<>();
        this.jdbc.sql("SELECT id, parent_id FROM folders WHERE account_id = ?")
            .param(ownerId)
            .query((rs) -> {
                parents.put(rs.getObject("id", UUID.class), rs.getObject("parent_id", UUID.class));
            });
        List<Share> shares = this.jdbc.sql("""
                SELECT fm.folder_id, fm.account_id, fm.role FROM folder_members fm
                JOIN folders f ON f.id = fm.folder_id WHERE f.account_id = ?
                """)
            .param(ownerId)
            .query((rs, row) -> new Share(rs.getObject("folder_id", UUID.class), rs.getObject("account_id", UUID.class),
                    Role.of(rs.getString("role"))))
            .list();
        Map<UUID, List<Share>> sharesOf = new HashMap<>();
        shares.forEach((share) -> sharesOf.computeIfAbsent(share.folderId(), (id) -> new ArrayList<>()).add(share));

        // Who should be a member of which of the owner's boards, and through which folder.
        Map<Key, Through> wanted = new LinkedHashMap<>();
        if (!shares.isEmpty()) {
            Map<UUID, UUID> filed = new LinkedHashMap<>();
            this.jdbc.sql("""
                    SELECT board_id, folder_id FROM board_members
                    WHERE account_id = ? AND role = 'owner' AND folder_id IS NOT NULL
                    """).param(ownerId).query((rs) -> {
                filed.put(rs.getObject("board_id", UUID.class), rs.getObject("folder_id", UUID.class));
            });
            filed.forEach((boardId, folderId) -> {
                List<UUID> chain = new ArrayList<>();
                for (UUID at = folderId; at != null && !chain.contains(at) && chain.size() < 100; at = parents.get(at)) {
                    chain.add(at);
                }
                // From the inside out, so that the outermost folder wins a tie.
                for (UUID at : chain) {
                    for (Share share : sharesOf.getOrDefault(at, List.of())) {
                        Key key = new Key(boardId, share.accountId());
                        Through current = wanted.get(key);
                        if (current == null || share.role().atLeast(current.role())) {
                            wanted.put(key, new Through(share.role(), at, folderId));
                        }
                    }
                }
            });
        }

        // What there is: the rows through the owner's folders, and every other row on the boards concerned.
        Map<Key, Through> existing = new HashMap<>();
        this.jdbc.sql("""
                SELECT m.board_id, m.account_id, m.role, m.via_folder, m.folder_id FROM board_members m
                JOIN folders f ON f.id = m.via_folder WHERE f.account_id = ?
                """).param(ownerId).query((rs) -> {
            existing.put(new Key(rs.getObject("board_id", UUID.class), rs.getObject("account_id", UUID.class)),
                    new Through(Role.of(rs.getString("role")), rs.getObject("via_folder", UUID.class),
                            rs.getObject("folder_id", UUID.class)));
        });
        Set<Key> taken = new HashSet<>();
        Set<UUID> wantedBoards = new HashSet<>();
        wanted.keySet().forEach((key) -> wantedBoards.add(key.boardId()));
        for (UUID boardId : wantedBoards) {
            this.jdbc.sql("SELECT account_id FROM board_members WHERE board_id = ?")
                .param(boardId)
                .query(UUID.class)
                .list()
                .forEach((accountId) -> taken.add(new Key(boardId, accountId)));
        }

        Set<UUID> changed = new HashSet<>();
        for (Map.Entry<Key, Through> entry : existing.entrySet()) {
            Key key = entry.getKey();
            Through want = wanted.get(key);
            if (want == null) {
                this.jdbc.sql("DELETE FROM board_members WHERE board_id = ? AND account_id = ? AND via_folder IS NOT NULL")
                    .params(key.boardId(), key.accountId())
                    .update();
                this.jdbc.sql("DELETE FROM element_parkings WHERE board_id = ? AND account_id = ?")
                    .params(key.boardId(), key.accountId())
                    .update();
                changed.add(key.boardId());
            }
            else if (!want.equals(entry.getValue())) {
                this.jdbc.sql("""
                        UPDATE board_members SET role = ?, via_folder = ?, folder_id = ?
                        WHERE board_id = ? AND account_id = ? AND via_folder IS NOT NULL
                        """)
                    .params(want.role().key(), want.viaFolder(), want.folderId(), key.boardId(), key.accountId())
                    .update();
                if (want.role() != entry.getValue().role()) {
                    changed.add(key.boardId());
                }
            }
        }
        for (Map.Entry<Key, Through> entry : wanted.entrySet()) {
            Key key = entry.getKey();
            if (existing.containsKey(key) || taken.contains(key)) {
                continue;
            }
            Through want = entry.getValue();
            this.jdbc.sql("""
                    INSERT INTO board_members (board_id, account_id, role, folder_id, added_at, via_folder)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """)
                .params(key.boardId(), key.accountId(), want.role().key(), want.folderId(),
                        timestamp(this.clock.instant()), want.viaFolder())
                .update();
            changed.add(key.boardId());
        }
        changed.forEach((boardId) -> this.events.publishEvent(new BoardChanged(boardId)));
    }

    // ---- Checks --------------------------------------------------------------------

    UUID ownerOf(UUID folderId) {
        return this.jdbc.sql("SELECT account_id FROM folders WHERE id = ?")
            .param(folderId)
            .query(UUID.class)
            .optional()
            .orElseThrow(ApiException::notFound);
    }

    void requireOwn(UUID folderId, UUID accountId) {
        UUID owner = ownerOf(folderId);
        if (!owner.equals(accountId)) {
            if (sees(accountId, folderId)) {
                throw ApiException.forbidden("forbidden", "Only the owner of the folder can do this.");
            }
            throw ApiException.notFound();
        }
    }

    /**
     * The owner of the folder, when the person may organise what lies in it: they
     * own it, or it or a folder around it is shared with them as an editor. Viewers
     * are refused, and people who do not see the folder learn nothing about it.
     */
    public UUID organiser(UUID folderId, UUID accountId) {
        UUID owner = ownerOf(folderId);
        if (owner.equals(accountId)) {
            return owner;
        }
        Role role = this.jdbc.sql("""
                WITH RECURSIVE up (id, parent_id, depth) AS (
                    SELECT id, parent_id, 1 FROM folders WHERE id = ?
                    UNION ALL
                    SELECT f.id, f.parent_id, up.depth + 1 FROM folders f JOIN up ON f.id = up.parent_id
                    WHERE up.depth < 100
                )
                SELECT fm.role FROM up JOIN folder_members fm ON fm.folder_id = up.id AND fm.account_id = ?
                ORDER BY fm.role
                LIMIT 1
                """).params(folderId, accountId).query(String.class).optional().map(Role::of).orElse(null);
        if (role == null) {
            throw ApiException.notFound();
        }
        if (role != Role.EDITOR) {
            throw ApiException.forbidden("forbidden", "Only editors of the folder can do this.");
        }
        return owner;
    }

    /** Whether the folder, or a folder it lies in, is shared with the person. */
    private boolean sees(UUID accountId, UUID folderId) {
        return this.jdbc.sql("""
                WITH RECURSIVE up (id, parent_id, depth) AS (
                    SELECT id, parent_id, 1 FROM folders WHERE id = ?
                    UNION ALL
                    SELECT f.id, f.parent_id, up.depth + 1 FROM folders f JOIN up ON f.id = up.parent_id
                    WHERE up.depth < 100
                )
                SELECT EXISTS (SELECT 1 FROM up JOIN folder_members fm ON fm.folder_id = up.id AND fm.account_id = ?)
                """).params(folderId, accountId).query(Boolean.class).single();
    }
}
