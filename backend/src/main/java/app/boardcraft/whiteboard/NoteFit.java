package app.boardcraft.whiteboard;

/**
 * How high a sticky note has to be for its text, as the web app sizes a note
 * whose text is typed ({@code grownToFitText} in {@code geometry.ts}): the text
 * is set smaller, from 16 down to 10, until it fits; a note that does not even
 * fit it at 10 grows taller. The server estimates the widths of the text, so a
 * note it sizes may be a little higher than a browser would make it.
 */
public final class NoteFit {

    /** The space between the edge of a note and its text. */
    public static final double PADDING = 12;

    /** The usual font size of the text on a note. */
    public static final double FONT_SIZE = 16;

    /** The smallest font size before a note grows instead. */
    public static final double MIN_FONT_SIZE = 10;

    private NoteFit() {
    }

    /**
     * The height a note of this width needs for its text, or its height if
     * that is enough. A note never gets lower.
     * @param text the note's text
     * @param w its width
     * @param h its height now
     * @return the height to give it
     */
    public static double height(String text, double w, double h) {
        if (text == null || text.isBlank()) {
            return h;
        }
        double room = Math.max(w - 2 * PADDING, FONT_SIZE);
        double inner = Math.max(h - 2 * PADDING, 0);
        for (double size = FONT_SIZE; size >= MIN_FONT_SIZE; size--) {
            if (linesHeight(TextEstimate.lines(text, room, size), size) <= inner) {
                return h;
            }
        }
        double needed = linesHeight(TextEstimate.lines(text, room, MIN_FONT_SIZE), MIN_FONT_SIZE) + 2 * PADDING;
        return Math.max(h, Math.ceil(needed));
    }

    private static double linesHeight(int lines, double fontSize) {
        return lines * fontSize * TextEstimate.LINE_HEIGHT;
    }
}
