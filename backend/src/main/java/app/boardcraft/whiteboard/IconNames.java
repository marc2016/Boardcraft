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
public final class IconNames {

    /** No name in the set is longer. */
    static final int MAX_LENGTH = 64;

    private static final String RESOURCE = "/icons/mdi-names.txt";

    private static final Set<String> NAMES = load();

    private IconNames() {
    }

    public static boolean contains(String name) {
        return NAMES.contains(name);
    }

    /**
     * The names that contain every one of the words, shorter names first, at
     * most {@code limit}: how an assistant finds an icon for a word.
     */
    public static java.util.List<String> search(java.util.List<String> words, int limit) {
        return NAMES.stream()
            .filter((name) -> words.stream().allMatch(name::contains))
            .sorted(java.util.Comparator.comparingInt(String::length).thenComparing(java.util.Comparator.naturalOrder()))
            .limit(limit)
            .toList();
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
