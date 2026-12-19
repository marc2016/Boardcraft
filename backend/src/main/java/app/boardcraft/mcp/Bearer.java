package app.boardcraft.mcp;

import java.util.Set;
import java.util.UUID;

/**
 * Who an assistant acts for, and what its token allows.
 * @param tokenId the token, or what stands in for it when counting changes
 * @param request the request of the assistant on a board that the changes belong to, told to the browsers with
 * them; null for assistants outside
 */
public record Bearer(UUID accountId, Set<String> scopes, UUID tokenId, String request) {

    public Bearer(UUID accountId, Set<String> scopes, UUID tokenId) {
        this(accountId, scopes, tokenId, null);
    }

    /** For the assistant on a board: the person, reading or also writing, and the request its changes belong to. */
    public static Bearer inApp(UUID accountId, boolean write, String request) {
        return new Bearer(accountId, write ? Set.of(Scopes.READ, Scopes.WRITE) : Set.of(Scopes.READ), accountId,
                request);
    }

    public boolean mayWrite() {
        return this.scopes.contains(Scopes.WRITE);
    }
}
