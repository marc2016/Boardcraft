package app.boardcraft.whiteboard;

/**
 * Text measured the way the server can: without a browser and its typeface,
 * every character counts by its kind as a share of the font size. A little
 * generous, so that what the server sizes for a text is not too small for it
 * in a browser, which measures exactly.
 */
public final class TextEstimate {

    /** The height of a line as a share of the font size, as in the web app. */
    public static final double LINE_HEIGHT = 1.3;

    private TextEstimate() {
    }

    /**
     * The width of a text in one line, estimated.
     * @param text the text
     * @param fontSize the font size in board units
     * @return the width in board units
     */
    public static double widthOf(String text, double fontSize) {
        double units = 0;
        for (int i = 0; i < text.length();) {
            int c = text.codePointAt(i);
            i += Character.charCount(c);
            if (c >= 0x2E80) {
                units += 1.05;
            }
            else if ("iIl.,:;|!'j ".indexOf(c) >= 0) {
                units += 0.3;
            }
            else if ("ftr()[]-\"".indexOf(c) >= 0) {
                units += 0.4;
            }
            else if ("mwMW@%".indexOf(c) >= 0) {
                units += 0.9;
            }
            else if (Character.isUpperCase(c)) {
                units += 0.7;
            }
            else {
                units += 0.58;
            }
        }
        return units * fontSize;
    }

    /**
     * How many lines a text takes when it is broken into lines no wider than
     * {@code room}: at its own line breaks, between words, and inside a word
     * only when the word alone is too wide, as the web app breaks it.
     * @param text the text
     * @param room the width of a line
     * @param fontSize the font size
     * @return the number of lines, at least one
     */
    public static int lines(String text, double room, double fontSize) {
        int lines = 0;
        double space = widthOf(" ", fontSize);
        for (String paragraph : (text == null ? "" : text).split("\n", -1)) {
            double width = 0;
            lines++;
            for (String word : paragraph.split(" ", -1)) {
                double wordWidth = widthOf(word, fontSize);
                double withSpace = width == 0 ? wordWidth : width + space + wordWidth;
                if (width > 0 && withSpace > room) {
                    lines++;
                    width = wordWidth;
                }
                else {
                    width = withSpace;
                }
                if (width > room && room > 0) {
                    // A word longer than a line is broken where a character stops fitting.
                    width = 0;
                    for (int i = 0; i < word.length();) {
                        int c = word.codePointAt(i);
                        i += Character.charCount(c);
                        double one = widthOf(Character.toString(c), fontSize);
                        if (width > 0 && width + one > room) {
                            lines++;
                            width = 0;
                        }
                        width += one;
                    }
                }
            }
        }
        return Math.max(1, lines);
    }
}
