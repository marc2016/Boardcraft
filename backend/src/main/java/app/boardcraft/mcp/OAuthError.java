package app.boardcraft.mcp;

/** An error answer of the authorization server, as RFC 6749 names them. */
class OAuthError extends RuntimeException {

    private final String error;

    private final int status;

    OAuthError(String error, String description) {
        this(error, description, 400);
    }

    OAuthError(String error, String description, int status) {
        super(description, null, false, false);
        this.error = error;
        this.status = status;
    }

    String error() {
        return this.error;
    }

    int status() {
        return this.status;
    }
}
