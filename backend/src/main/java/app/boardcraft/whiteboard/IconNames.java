package app.boardcraft.whiteboard;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * The names of the Material Design Icons an icon on a board can have. The list
 * is written by the web app's build ({@code frontend/scripts/icons.mjs}) from
 * the icon set it ships; it only ever grows, so that an icon placed once stays
 * valid when the set is updated.
 */
final class IconNames {

    /** No name in the set is longer. */
    static final int MAX_LENGTH = 64;

    private static final String RESOURCE = "/icons/mdi-names.txt";

    private static final Set<String> NAMES = load();

    private IconNames() {
    }

    static boolean contains(String name) {
        return NAMES.contains(name);
    }

    static int count() {
        return NAMES.size();
    }

    private static Set<String> load() {
        try (InputStream in = IconNames.class.getResourceAsStream(RESOURCE)) {
            if (in == null) {
                throw new IllegalStateException("The list of icon names " + RESOURCE + " is missing.");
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
