package app.boardcraft.miro;

/**
 * Why a Miro import did not work, as a reason the web app words: for example
 * {@code miro_access_denied} when Miro did not accept the access.
 */
class MiroFailure extends RuntimeException {

    private final String code;

    MiroFailure(String code, String message) {
        super(message, null, false, false);
        this.code = code;
    }

    String code() {
        return this.code;
    }
}
