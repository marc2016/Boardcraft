package app.boardcraft.mcp;

import java.util.Set;
import java.util.UUID;

/** Who an assistant acts for, and what its token allows. */
public record Bearer(UUID accountId, Set<String> scopes, UUID tokenId) {

    public boolean mayWrite() {
        return this.scopes.contains(Scopes.WRITE);
    }
}
