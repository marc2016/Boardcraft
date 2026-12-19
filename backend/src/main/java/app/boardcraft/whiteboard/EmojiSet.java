package app.boardcraft.whiteboard;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * The emoji an emoji element or a reaction can have: every emoji of the set the
 * web app ships (Twemoji), toned forms included, each fully qualified. The list
 * is written by the web app's build ({@code frontend/scripts/emoji.mjs}); it
 * only ever grows, so that an emoji placed once stays valid when the set is
 * updated.
 */
public final class EmojiSet {

    /** No emoji in the set is longer, in UTF-16 units. */
    static final int MAX_LENGTH = 32;

    private static final String RESOURCE = "/emoji/emoji.txt";

    private static final Set<String> NAMES = load();

    private EmojiSet() {
    }

    public static boolean contains(String emoji) {
        return NAMES.contains(emoji);
    }

    static int count() {
        return NAMES.size();
    }

    private static Set<String> load() {
        try (InputStream in = EmojiSet.class.getResourceAsStream(RESOURCE)) {
            if (in == null) {
                throw new IllegalStateException("The list of emoji " + RESOURCE + " is missing.");
            }
            return new String(in.readAllBytes(), StandardCharsets.UTF_8).lines()
                .map(String::strip)
                .filter(line -> !line.isEmpty())
                .collect(Collectors.toUnmodifiableSet());
        }
        catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }
}
