package app.boardcraft.mcp;

import java.util.Set;
import java.util.UUID;

/**
 * Who an assistant acts for, and what its token allows.
 * @param tokenId the token, or what stands in for it when counting changes
 * @param request the request of the assistant on a board that the changes belong to, told to the browsers with
 * them; null for assistants outside
 * @param typed what the person typed in that request; null for assistants outside
 * @param view the part of the board the person sees, as x, y, width and height; null when not known
 * @param connection the id of the tab the person asked from, on the board's socket; null when there is none
 * @param board the one board a token is limited to; null for a token that reaches every board of the person
 */
public record Bearer(UUID accountId, Set<String> scopes, UUID tokenId, String request, String typed, double[] view,
        String connection, UUID board) {

    public Bearer(UUID accountId, Set<String> scopes, UUID tokenId) {
        this(accountId, scopes, tokenId, null);
    }

    /** A token of a script or an assistant outside, for every board of the person or for one. */
    public Bearer(UUID accountId, Set<String> scopes, UUID tokenId, UUID board) {
        this(accountId, scopes, tokenId, null, null, null, null, board);
    }

    /** Whether the token reaches this board: every board of the person, or the one it is limited to. */
    public boolean reaches(UUID boardId) {
        return this.board == null || this.board.equals(boardId);
    }

    /** Whether this is the assistant on a board, asked by a person who has the board open. */
    public boolean onBoard() {
        return this.request != null;
    }

    /** For the assistant on a board: the person, reading or also writing, and the request its changes belong to. */
    public static Bearer inApp(UUID accountId, boolean write, String request, String typed) {
        return inApp(accountId, write, request, typed, null, null);
    }

    /** As above, with what the person sees and the tab they asked from. */
    public static Bearer inApp(UUID accountId, boolean write, String request, String typed, double[] view,
            String connection) {
        return new Bearer(accountId, write ? Set.of(Scopes.READ, Scopes.WRITE) : Set.of(Scopes.READ), accountId,
                request, typed == null ? "" : typed, view, connection, null);
    }

    /**
     * Whether the server may fetch this address for the assistant. On a board
     * only an address the person typed is fetched: text on the board could
     * otherwise make the server call an address and carry content away in it.
     * An assistant outside reaches the internet by itself.
     */
    public boolean mayFetch(String address) {
        return this.typed == null || (address != null && !address.isBlank() && this.typed.contains(address.strip()));
    }

    public boolean mayWrite() {
        return this.scopes.contains(Scopes.WRITE);
    }
}
