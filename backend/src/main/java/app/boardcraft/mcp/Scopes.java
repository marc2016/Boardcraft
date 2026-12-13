package app.boardcraft.mcp;

import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

/** What a token may do. A token never gives more than the person's role on a board. */
public final class Scopes {

    public static final String READ = "boards:read";

    public static final String WRITE = "boards:write";

    /** Asked for by clients that want a refresh token; refresh tokens are issued anyway. */
    public static final String OFFLINE = "offline_access";

    public static final List<String> SUPPORTED = List.of(READ, WRITE, OFFLINE);

    /** What a client gets when it does not say. */
    public static final String DEFAULT = READ + " " + WRITE;

    private Scopes() {
    }

    static Set<String> parse(String scope) {
        if (scope == null || scope.isBlank()) {
            return Set.of();
        }
        return Arrays.stream(scope.trim().split("\\s+")).collect(Collectors.toCollection(LinkedHashSet::new));
    }

    /**
     * The scopes a request asks for, cleaned: unknown ones are an error, writing
     * implies reading. Null when the request names an unknown scope.
     */
    static String requested(String scope) {
        Set<String> asked = parse(scope);
        if (asked.isEmpty()) {
            return DEFAULT;
        }
        if (!SUPPORTED.containsAll(asked)) {
            return null;
        }
        Set<String> granted = new LinkedHashSet<>();
        granted.add(READ);
        if (asked.contains(WRITE)) {
            granted.add(WRITE);
        }
        if (asked.contains(OFFLINE)) {
            granted.add(OFFLINE);
        }
        return String.join(" ", granted);
    }
}
