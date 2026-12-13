package app.boardcraft.mcp;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;

/**
 * Where a client may send the person back: an https address, or an http address
 * on the own machine (RFC 8252). Nothing else, such as custom schemes.
 */
final class RedirectUris {

    private static final Set<String> LOOPBACK = Set.of("localhost", "127.0.0.1", "[::1]", "::1");

    private RedirectUris() {
    }

    static boolean acceptable(String value) {
        URI uri = parse(value);
        if (uri == null || uri.getRawFragment() != null || uri.getHost() == null || uri.getRawUserInfo() != null) {
            return false;
        }
        String scheme = uri.getScheme().toLowerCase(Locale.ROOT);
        return scheme.equals("https") || (scheme.equals("http") && loopback(uri));
    }

    /** Exact match, except that the port of a loopback address may differ. */
    static boolean matches(String registered, String presented) {
        if (registered.equals(presented)) {
            return true;
        }
        URI a = parse(registered);
        URI b = parse(presented);
        if (a == null || b == null || !"http".equalsIgnoreCase(a.getScheme()) || !loopback(a)) {
            return false;
        }
        return "http".equalsIgnoreCase(b.getScheme()) && a.getHost().equalsIgnoreCase(b.getHost())
                && Objects.equals(a.getRawPath(), b.getRawPath()) && Objects.equals(a.getRawQuery(), b.getRawQuery())
                && b.getRawFragment() == null && b.getRawUserInfo() == null;
    }

    /** The host the person is sent back to, as the consent page names it. */
    static String host(String value) {
        URI uri = parse(value);
        return uri != null ? uri.getHost() : value;
    }

    private static boolean loopback(URI uri) {
        return LOOPBACK.contains(uri.getHost().toLowerCase(Locale.ROOT));
    }

    private static URI parse(String value) {
        if (value == null || value.length() > 2000) {
            return null;
        }
        try {
            URI uri = new URI(value);
            return uri.isAbsolute() && uri.getScheme() != null ? uri : null;
        }
        catch (URISyntaxException ex) {
            return null;
        }
    }
}
