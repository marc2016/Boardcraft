package app.boardcraft.whiteboard;

/** A change that the server does not accept. The code tells the web app why. */
public class Refused extends RuntimeException {

    private final String code;

    Refused(String code) {
        super(code);
        this.code = code;
    }

    String code() {
        return this.code;
    }
}
