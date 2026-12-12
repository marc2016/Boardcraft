package app.boardcraft.accounts;

import java.util.UUID;

/**
 * All sessions of an account were ended. Published so that whatever the person
 * still has open through a session, such as the live connection of a board, is
 * closed without waiting for the next regular check.
 */
public record SessionsEnded(UUID accountId) {
}
