package app.boardcraft.boards;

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

    /**
     * Deletes an account.
     * @param ownedBoards what happens to the boards the account owns; may be null
     * only when it owns none
     */
    @Transactional
    public void delete(UUID adminId, UUID accountId, OwnedBoards ownedBoards) {
        this.accounts.other(adminId, accountId);
        List<UUID> memberOf = boardsOf(accountId, false);
        List<UUID> owned = boardsOf(accountId, true);
        if (!owned.isEmpty() && ownedBoards == null) {
            throw ApiException.conflict("boards_choice_required",
                    "This account owns boards. Say whether to take them over or to delete them.");
        }
        for (UUID boardId : owned) {
            if (ownedBoards == OwnedBoards.DELETE) {
                this.jdbc.sql("DELETE FROM boards WHERE id = ?").param(boardId).update();
            }
            else {
                // The old owner goes first: a board has one owner at any moment.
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

    private List<UUID> boardsOf(UUID accountId, boolean ownedOnly) {
        return this.jdbc
            .sql("SELECT board_id FROM board_members WHERE account_id = ?" + (ownedOnly ? " AND role = 'owner'" : ""))
            .param(accountId)
            .query(UUID.class)
            .list();
    }
}
