package app.boardcraft.whiteboard;

import java.util.Map;

/**
 * How high a shape has to be for its text, as the web app sizes a shape whose
 * text is typed or formatted ({@code grownToFitText} in {@code geometry.ts}):
 * the text keeps the size its format gives it, and a shape it does not fit
 * grows taller. Ellipses and diamonds set their text in the middle part of
 * their box only. The server estimates the widths of the text, so a shape it
 * sizes may be a little higher than a browser would make it.
 */
public final class ShapeFit {

    /** The space between the edge of the text area of a shape and its text. */
    public static final double PADDING = 12;

    /** The font sizes of the text sizes of a shape's format, as in the web app. */
    private static final Map<String, Double> FONT_SIZES = Map.of("s", 12.0, "m", 16.0, "l", 24.0, "xl", 36.0);

    /** How much wider than the app's own typeface a font of a format sets text. */
    private static final Map<String, Double> FONT_WIDTHS = Map.of("sans", 1.0, "serif", 1.0, "mono", 1.1, "hand",
            0.9);

    /** How much wider bold text is than regular text. */
    private static final double BOLD_WIDTH = 1.08;

    private ShapeFit() {
    }

    /**
     * The height a shape of this width needs for its text in its format, or
     * its height if that is enough. A shape never gets lower.
     * @param shape the kind of shape: rectangle, ellipse or diamond
     * @param text its text
     * @param textSize the text size of its format (s, m, l or xl), or null for m
     * @param font the font of its format, or null for sans
     * @param bold whether its text is bold
     * @param w its width
     * @param h its height now
     * @return the height to give it
     */
    public static double height(String shape, String text, String textSize, String font, boolean bold, double w,
            double h) {
        if (text == null || text.isBlank()) {
            return h;
        }
        double share = share(shape);
        double fontSize = FONT_SIZES.getOrDefault(textSize == null ? "m" : textSize, 16.0);
        double widen = FONT_WIDTHS.getOrDefault(font == null ? "sans" : font, 1.0) * (bold ? BOLD_WIDTH : 1);
        // A wider face takes as much room as the usual one in a narrower line.
        double room = Math.max(w * share - 2 * PADDING, 16) / widen;
        double lines = TextEstimate.lines(text, room, fontSize);
        double needed = (lines * fontSize * TextEstimate.LINE_HEIGHT + 2 * PADDING) / share;
        return needed <= h ? h : Math.ceil(needed);
    }

    /** The share of a shape's box its text is set in, both ways, as in the web app. */
    private static double share(String shape) {
        return switch (shape == null ? "" : shape) {
            case "ellipse" -> 0.72;
            case "diamond" -> 0.54;
            default -> 1;
        };
    }
}
