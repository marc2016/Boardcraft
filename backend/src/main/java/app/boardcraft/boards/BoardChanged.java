package app.boardcraft.boards;

import java.util.UUID;

/**
 * Something about a board changed that people who have it open need to know at
 * once: its name, its background, who its members are and what they may do, or
 * that it went to the trash. Published after the change; whoever listens looks
 * up the new state itself.
 */
public record BoardChanged(UUID boardId) {
}
