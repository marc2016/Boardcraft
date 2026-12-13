package app.boardcraft.videos;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Recognises links to videos of YouTube and Vimeo and checks the parts a video
 * element keeps. Only the checked parts are ever used again, so that nothing of
 * a pasted link reaches a player's address or a request to a provider.
 */
public final class VideoLinks {

    public static final String YOUTUBE = "youtube";

    public static final String VIMEO = "vimeo";

    public static final Set<String> PROVIDERS = Set.of(YOUTUBE, VIMEO);

    /** The provider of a video file uploaded for the board (#120); its id names the file. */
    public static final String FILE = "file";

    /** The latest start time in a video, in seconds. */
    public static final int MAX_START = 86_400;

    private static final Pattern YOUTUBE_ID = Pattern.compile("[A-Za-z0-9_-]{11}");

    private static final Pattern VIMEO_ID = Pattern.compile("[0-9]{1,12}");

    private static final Pattern VIMEO_HASH = Pattern.compile("[0-9a-f]{6,20}");

    private static final Pattern TIME = Pattern.compile("(?:(\\d+)h)?(?:(\\d+)m)?(?:(\\d+)s?)?");

    private static final Set<String> YOUTUBE_HOSTS = Set.of("youtube.com", "www.youtube.com", "m.youtube.com",
            "music.youtube.com", "youtube-nocookie.com", "www.youtube-nocookie.com");

    private static final Set<String> VIMEO_HOSTS = Set.of("vimeo.com", "www.vimeo.com", "player.vimeo.com");

    /** A video and where it starts, in whole seconds. {@code hash} is Vimeo's private hash, or null. */
    public record Link(String provider, String video, String hash, long start) {
    }

    private VideoLinks() {
    }

    /** The video a link points to, or nothing if it points to no single video of YouTube or Vimeo. */
    public static Optional<Link> parse(String text) {
        if (text == null || text.length() > 2_000) {
            return Optional.empty();
        }
        URI uri;
        try {
            uri = new URI(text.strip());
        }
        catch (URISyntaxException ex) {
            return Optional.empty();
        }
        String scheme = uri.getScheme();
        String host = uri.getHost();
        if (scheme == null || host == null || !(scheme.equalsIgnoreCase("https") || scheme.equalsIgnoreCase("http"))
                || uri.getPort() != -1 || uri.getRawUserInfo() != null) {
            return Optional.empty();
        }
        host = host.toLowerCase(Locale.ROOT);
        String path = uri.getRawPath() == null ? "" : uri.getRawPath();
        String query = uri.getRawQuery();
        String fragment = uri.getRawFragment();
        if (host.equals("youtu.be")) {
            return youtube(segment(path, 0), query);
        }
        if (YOUTUBE_HOSTS.contains(host)) {
            if (path.equals("/watch")) {
                return youtube(parameter(query, "v"), query);
            }
            String first = segment(path, 0);
            if (Set.of("shorts", "embed", "live", "v").contains(first)) {
                return youtube(segment(path, 1), query);
            }
            return Optional.empty();
        }
        if (VIMEO_HOSTS.contains(host)) {
            String id;
            String hash;
            if (host.equals("player.vimeo.com")) {
                if (!"video".equals(segment(path, 0))) {
                    return Optional.empty();
                }
                id = segment(path, 1);
                hash = parameter(query, "h");
                if (segment(path, 2) != null) {
                    return Optional.empty();
                }
            }
            else {
                id = segment(path, 0);
                hash = segment(path, 1);
                if (segment(path, 2) != null) {
                    return Optional.empty();
                }
                if (hash == null) {
                    hash = parameter(query, "h");
                }
            }
            if (!validId(VIMEO, id) || !validHash(VIMEO, hash)) {
                return Optional.empty();
            }
            long start = time(fragment != null && fragment.startsWith("t=") ? fragment.substring(2) : null);
            return Optional.of(new Link(VIMEO, id, hash, start));
        }
        return Optional.empty();
    }

    /** Whether this is the form of a video id at this provider. */
    public static boolean validId(String provider, String id) {
        if (id == null) {
            return false;
        }
        return switch (provider) {
            case YOUTUBE -> YOUTUBE_ID.matcher(id).matches();
            case VIMEO -> VIMEO_ID.matcher(id).matches();
            default -> false;
        };
    }

    /** Whether this hash may go with a video of this provider: none for YouTube, Vimeo's form or none for Vimeo. */
    public static boolean validHash(String provider, String hash) {
        if (hash == null) {
            return true;
        }
        return VIMEO.equals(provider) && VIMEO_HASH.matcher(hash).matches();
    }

    /** The public page of a video, as the providers' oEmbed endpoints want it. */
    public static String page(Link link) {
        if (YOUTUBE.equals(link.provider())) {
            return "https://www.youtube.com/watch?v=" + link.video();
        }
        return "https://vimeo.com/" + link.video() + (link.hash() != null ? "/" + link.hash() : "");
    }

    private static Optional<Link> youtube(String id, String query) {
        if (!validId(YOUTUBE, id)) {
            return Optional.empty();
        }
        String start = parameter(query, "t");
        if (start == null) {
            start = parameter(query, "start");
        }
        return Optional.of(new Link(YOUTUBE, id, null, time(start)));
    }

    /** Seconds from {@code 90}, {@code 90s}, {@code 1m30s} or {@code 1h2m3s}; 0 for anything else. */
    public static long time(String text) {
        if (text == null || text.isEmpty() || text.length() > 12) {
            return 0;
        }
        Matcher matcher = TIME.matcher(text);
        if (!matcher.matches()) {
            return 0;
        }
        long seconds = 0;
        if (matcher.group(1) != null) {
            seconds += Long.parseLong(matcher.group(1)) * 3600;
        }
        if (matcher.group(2) != null) {
            seconds += Long.parseLong(matcher.group(2)) * 60;
        }
        if (matcher.group(3) != null) {
            seconds += Long.parseLong(matcher.group(3));
        }
        return Math.min(seconds, MAX_START);
    }

    private static String segment(String path, int index) {
        String[] parts = path.split("/");
        int seen = -1;
        for (String part : parts) {
            if (part.isEmpty()) {
                continue;
            }
            seen++;
            if (seen == index) {
                return part;
            }
        }
        return null;
    }

    private static String parameter(String query, String name) {
        if (query == null) {
            return null;
        }
        for (String pair : query.split("&")) {
            int equals = pair.indexOf('=');
            if (equals > 0 && pair.substring(0, equals).equals(name)) {
                return pair.substring(equals + 1);
            }
        }
        return null;
    }
}
