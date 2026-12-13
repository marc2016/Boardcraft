package app.boardcraft.images;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Optional;

/**
 * Recognises the video files that browsers play: MP4 (but not QuickTime, which
 * only Safari plays) and WebM, by their first bytes. Whether the codec inside
 * plays is left to the browser.
 */
public final class VideoFormat {

    public static final String MP4 = "video/mp4";

    public static final String WEBM = "video/webm";

    /** How many bytes of the start of a file are enough to recognise it. */
    public static final int HEAD = 64;

    private static final byte[] EBML = { 0x1A, 0x45, (byte) 0xDF, (byte) 0xA3 };

    private VideoFormat() {
    }

    /** The content type of a video file by its first bytes, or empty for anything else. */
    public static Optional<String> recognise(byte[] head) {
        if (head.length >= 12 && "ftyp".equals(ascii(head, 4, 8))) {
            String brand = ascii(head, 8, 12);
            return "qt  ".equals(brand) ? Optional.empty() : Optional.of(MP4);
        }
        if (head.length >= 8 && Arrays.equals(head, 0, 4, EBML, 0, 4)
                && new String(head, 0, Math.min(head.length, HEAD), StandardCharsets.ISO_8859_1).contains("webm")) {
            return Optional.of(WEBM);
        }
        return Optional.empty();
    }

    private static String ascii(byte[] bytes, int from, int to) {
        return new String(bytes, from, to - from, StandardCharsets.ISO_8859_1);
    }
}
