package app.boardcraft.boards;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import app.boardcraft.accounts.AccountService;
import app.boardcraft.web.ApiException;

/**
 * Deleting an account by an administrator, together with what becomes of the
 * boards it owns. It lives here because it needs both accounts and boards.
 */
@Service
public class AccountRemoval {

    /** What happens to the boards an account owns when it is deleted. */
    public enum OwnedBoards {

        /** The administrator who deletes the account becomes their owner. */
        TRANSFER,

        /** They are deleted for good, for all their members. */
        DELETE;

        /**
         * @return null when nothing was chosen
         */
        public static OwnedBoards of(String key) {
            if (key == null) {
                return null;
            }
            return switch (key) {
                case "transfer" -> TRANSFER;
                case "delete" -> DELETE;
                default -> throw ApiException.badRequest("invalid_boards_choice",
                        "The boards are either \"transfer\" or \"delete\".");
            };
        }

    }

    private final JdbcClient jdbc;

    private final AccountService accounts;

    private final BoardMembers members;

    private final ApplicationEventPublisher events;

    AccountRemoval(JdbcClient jdbc, AccountService accounts, BoardMembers members, ApplicationEventPublisher events) {
        this.jdbc = jdbc;
        this.accounts = accounts;
        this.members = members;
        this.events = events;
    }

    /** How many boards each account owns, the ones in the trash included. */
    public Map<UUID, Integer> ownedBoardCounts() {
        return this.jdbc.sql("SELECT account_id, count(*) AS boards FROM board_members WHERE role = 'owner' GROUP BY account_id")
            .query((rs, row) -> Map.entry(rs.getObject("account_id", UUID.class), rs.getInt("boards")))
            .list()
            .stream()
            .collect(Collectors.toMap(Map.Entry::getKey, Map.Entry::getValue));
    }

    /** A board an account owns, as its page in the administration shows it: name and counts only. */
    public record OwnedBoard(String name, int elements, int members, Instant lastEditedAt, boolean inBin) {
    }

    /** The boards an account owns, by name. */
    public List<OwnedBoard> ownedBoards(UUID accountId) {
        return this.jdbc.sql("""
                SELECT b.name, b.last_edited_at, b.deleted_at IS NOT NULL AS in_bin,
                       (SELECT count(*) FROM board_elements e WHERE e.board_id = b.id AND NOT e.deleted) AS elements,
                       (SELECT count(*) FROM board_members o WHERE o.board_id = b.id) AS members
                FROM boards b JOIN board_members m ON m.board_id = b.id AND m.role = 'owner'
                WHERE m.account_id = ?
                ORDER BY lower(b.name), b.created_at
                """)
            .param(accountId)
            .query((rs, row) -> new OwnedBoard(rs.getString("name"), rs.getInt("elements"), rs.getInt("members"),
                    rs.getTimestamp("last_edited_at").toInstant(), rs.getBoolean("in_bin")))
            .list();
    }

    /**
     * Deletes an account.
     * @param ownedBoards what happens to the boards the account owns; may be null
     * only when it owns none
     */
    @Transactional
    public void delete(UUID adminId, UUID accountId, OwnedBoards ownedBoards) {
        this.accounts.other(adminId, accountId);
        List<UUID> memberOf = boardsOf(accountId, false);
        // Boards with another owner stay with them; the account's membership goes with the account.
        List<UUID> owned = boardsOf(accountId, true).stream().filter((boardId) -> !coOwned(boardId, accountId)).toList();
        if (!owned.isEmpty() && ownedBoards == null) {
            throw ApiException.conflict("boards_choice_required",
                    "This account owns boards. Say whether to take them over or to delete them.");
        }
        for (UUID boardId : owned) {
            if (ownedBoards == OwnedBoards.DELETE) {
                this.jdbc.sql("DELETE FROM boards WHERE id = ?").param(boardId).update();
            }
            else {
                this.jdbc.sql("DELETE FROM board_members WHERE board_id = ? AND account_id = ?")
                    .params(boardId, accountId)
                    .update();
                if (this.members.roleOf(boardId, adminId).isPresent()) {
                    this.members.setRole(boardId, adminId, Role.OWNER);
                }
                else {
                    this.members.insert(boardId, adminId, Role.OWNER);
                }
            }
        }
        this.accounts.delete(adminId, accountId);
        // People who have one of these boards open learn of it at once.
        memberOf.forEach((boardId) -> this.events.publishEvent(new BoardChanged(boardId)));
    }

    /** What deleting the own account would do to the boards it owns. */
    public record OwnDeletion(int handedOver, int deleted, boolean lastAdministrator) {
    }

    /** Says what {@link #deleteOwn} would do, without doing it. */
    public OwnDeletion ownDeletion(UUID accountId) {
        int handedOver = 0;
        int deleted = 0;
        for (UUID boardId : boardsOf(accountId, true)) {
            if (coOwned(boardId, accountId) || heirOf(boardId, accountId) != null) {
                handedOver++;
            }
            else {
                deleted++;
            }
        }
        return new OwnDeletion(handedOver, deleted, this.accounts.isLastAdmin(accountId));
    }

    /**
     * Deletes the own account after the person typed its email address. Owned boards
     * with other owners stay with them, owned boards with other members go to the
     * member {@link #heirOf} names; the others, and
     * those in the trash, are deleted for good.
     */
    @Transactional
    public void deleteOwn(UUID accountId, String confirmation) {
        String email = this.accounts.require(accountId).email();
        if (confirmation == null || !confirmation.trim().equalsIgnoreCase(email)) {
            throw ApiException.badRequest("confirmation_mismatch",
                    "Type the email address of your account to confirm.");
        }
        if (this.accounts.isLastAdmin(accountId)) {
            throw ApiException.conflict("last_administrator",
                    "You are the last administrator. Make someone else an administrator first.");
        }
        List<UUID> memberOf = boardsOf(accountId, false);
        for (UUID boardId : boardsOf(accountId, true)) {
            if (coOwned(boardId, accountId)) {
                // The other owners keep it; the membership goes with the account.
                continue;
            }
            UUID heir = heirOf(boardId, accountId);
            if (heir == null) {
                this.jdbc.sql("DELETE FROM boards WHERE id = ?").param(boardId).update();
            }
            else {
                this.jdbc.sql("DELETE FROM board_members WHERE board_id = ? AND account_id = ?")
                    .params(boardId, accountId)
                    .update();
                this.members.setRole(boardId, heir, Role.OWNER);
            }
        }
        this.accounts.deleteOwn(accountId);
        memberOf.forEach((boardId) -> this.events.publishEvent(new BoardChanged(boardId)));
    }

    /**
     * The member who takes over a board of a person who deletes the own account:
     * editors before viewers, the one added first. Null for a board in the trash
     * or without other members.
     */
    private UUID heirOf(UUID boardId, UUID ownerId) {
        return this.jdbc.sql("""
                SELECT m.account_id FROM board_members m JOIN boards b ON b.id = m.board_id
                WHERE m.board_id = ? AND m.account_id <> ? AND b.deleted_at IS NULL
                ORDER BY m.role = 'editor' DESC, m.added_at, m.account_id
                LIMIT 1""")
            .params(boardId, ownerId)
            .query(UUID.class)
            .optional()
            .orElse(null);
    }

    /** Whether somebody besides the person owns the board too. */
    private boolean coOwned(UUID boardId, UUID ownerId) {
        return this.jdbc.sql("""
                SELECT EXISTS (SELECT 1 FROM board_members WHERE board_id = ? AND role = 'owner' AND account_id <> ?)
                """).params(boardId, ownerId).query(Boolean.class).single();
    }

    private List<UUID> boardsOf(UUID accountId, boolean ownedOnly) {
        return this.jdbc
            .sql("SELECT board_id FROM board_members WHERE account_id = ?" + (ownedOnly ? " AND role = 'owner'" : ""))
            .param(accountId)
            .query(UUID.class)
            .list();
    }
}
