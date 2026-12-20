package app.boardcraft.links;

import java.net.URI;
import java.net.URISyntaxException;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * The addresses a link card may carry, and what the head of a web page says
 * about itself: its title, description, site name, preview picture and icons,
 * from Open Graph and Twitter card data, with the page's own title and
 * description as fallbacks. The scan is forgiving and needs no HTML library:
 * only {@code <meta>}, {@code <link>} and {@code <title>} matter.
 */
public final class LinkPages {

    public static final int MAX_URL = 2_000;

    public static final int MAX_TITLE = 200;

    public static final int MAX_DESCRIPTION = 300;

    public static final int MAX_SITE = 100;

    /** What a page says about itself; texts are empty and addresses null where it says nothing. */
    public record Page(String title, String description, String site, URI image, List<URI> icons) {
    }

    private static final Pattern TAG = Pattern.compile("<(meta|link)\\b([^>]*)>", Pattern.CASE_INSENSITIVE);

    private static final Pattern TITLE = Pattern.compile("<title\\b[^>]*>(.*?)</title\\s*>",
            Pattern.CASE_INSENSITIVE | Pattern.DOTALL);

    private static final Pattern ATTRIBUTE = Pattern
        .compile("([a-zA-Z_:][-a-zA-Z0-9_:.]*)\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s\"'=<>`]+))");

    private static final Pattern CHARSET = Pattern.compile("charset\\s*=\\s*[\"']?([-a-zA-Z0-9_.:]+)",
            Pattern.CASE_INSENSITIVE);

    private static final Pattern ENTITY = Pattern.compile("&(#[0-9]{1,7}|#[xX][0-9a-fA-F]{1,6}|[a-zA-Z]{2,8});");

    private static final Map<String, String> ENTITIES = Map.ofEntries(Map.entry("amp", "&"), Map.entry("lt", "<"),
            Map.entry("gt", ">"), Map.entry("quot", "\""), Map.entry("apos", "'"), Map.entry("nbsp", " "),
            Map.entry("ndash", "–"), Map.entry("mdash", "—"), Map.entry("hellip", "…"), Map.entry("laquo", "«"),
            Map.entry("raquo", "»"), Map.entry("lsquo", "‘"), Map.entry("rsquo", "’"), Map.entry("ldquo", "“"),
            Map.entry("rdquo", "”"), Map.entry("bdquo", "„"), Map.entry("auml", "ä"), Map.entry("ouml", "ö"),
            Map.entry("uuml", "ü"), Map.entry("Auml", "Ä"), Map.entry("Ouml", "Ö"), Map.entry("Uuml", "Ü"),
            Map.entry("szlig", "ß"), Map.entry("eacute", "é"), Map.entry("egrave", "è"), Map.entry("agrave", "à"),
            Map.entry("ccedil", "ç"), Map.entry("copy", "©"), Map.entry("reg", "®"), Map.entry("middot", "·"),
            Map.entry("bull", "•"), Map.entry("euro", "€"));

    private LinkPages() {
    }

    /**
     * The address as a link card keeps it: stripped, http or https, with a host
     * and without user information, at most {@link #MAX_URL} characters; or
     * empty for anything else, {@code javascript:} and {@code data:} among it.
     */
    public static Optional<URI> checkUrl(String text) {
        if (text == null) {
            return Optional.empty();
        }
        String stripped = text.strip();
        if (stripped.isEmpty() || stripped.length() > MAX_URL || stripped.chars().anyMatch(Character::isWhitespace)) {
            return Optional.empty();
        }
        URI uri;
        try {
            uri = new URI(stripped);
        }
        catch (URISyntaxException ex) {
            return Optional.empty();
        }
        String scheme = uri.getScheme();
        if (scheme == null || !(scheme.equalsIgnoreCase("http") || scheme.equalsIgnoreCase("https"))
                || uri.getHost() == null || uri.getHost().isEmpty() || uri.getRawUserInfo() != null) {
            return Optional.empty();
        }
        return Optional.of(uri);
    }

    /** The host of the address without a leading {@code www.}, as the name of a site that names none. */
    public static String siteOf(URI uri) {
        String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase(Locale.ROOT);
        return cut(host.startsWith("www.") ? host.substring(4) : host, MAX_SITE);
    }

    /** What the page at this address says about itself; {@code contentType} may name its charset. */
    public static Page read(URI base, String contentType, byte[] bytes) {
        String html = decode(contentType, bytes);
        // What a page says about itself stands in its head.
        int headEnd = html.toLowerCase(Locale.ROOT).indexOf("</head");
        if (headEnd > 0) {
            html = html.substring(0, headEnd);
        }
        Map<String, String> meta = new HashMap<>();
        List<URI> touchIcons = new ArrayList<>();
        List<URI> icons = new ArrayList<>();
        Matcher tags = TAG.matcher(html);
        while (tags.find()) {
            Map<String, String> attributes = attributes(tags.group(2));
            if (tags.group(1).equalsIgnoreCase("meta")) {
                String key = attributes.getOrDefault("property", attributes.get("name"));
                String content = attributes.get("content");
                if (key != null && content != null) {
                    meta.putIfAbsent(key.strip().toLowerCase(Locale.ROOT), content);
                }
                continue;
            }
            String rel = attributes.getOrDefault("rel", "").toLowerCase(Locale.ROOT);
            String href = attributes.get("href");
            if (href == null) {
                continue;
            }
            List<String> rels = List.of(rel.strip().split("\\s+"));
            if (rels.contains("apple-touch-icon") || rels.contains("apple-touch-icon-precomposed")) {
                resolve(base, href).ifPresent(touchIcons::add);
            }
            else if (rels.contains("icon")) {
                resolve(base, href).ifPresent(icons::add);
            }
        }
        String pageTitle = "";
        Matcher title = TITLE.matcher(html);
        if (title.find()) {
            pageTitle = title.group(1);
        }
        String foundTitle = first(meta.get("og:title"), meta.get("twitter:title"), pageTitle);
        String description = first(meta.get("og:description"), meta.get("twitter:description"),
                meta.get("description"));
        String site = first(meta.get("og:site_name"), meta.get("application-name"));
        URI image = null;
        for (String key : List.of("og:image:secure_url", "og:image", "og:image:url", "twitter:image",
                "twitter:image:src")) {
            String value = meta.get(key);
            if (value != null) {
                image = resolve(base, decodeEntities(value).strip()).orElse(null);
                if (image != null) {
                    break;
                }
            }
        }
        List<URI> allIcons = new ArrayList<>(touchIcons);
        allIcons.addAll(icons);
        resolve(base, "/favicon.ico").filter((ico) -> !allIcons.contains(ico)).ifPresent(allIcons::add);
        return new Page(cut(foundTitle, MAX_TITLE), cut(description, MAX_DESCRIPTION),
                site.isEmpty() ? siteOf(base) : cut(site, MAX_SITE), image, List.copyOf(allIcons));
    }

    /** The first of these texts that says something, cleaned, or empty. */
    private static String first(String... texts) {
        for (String text : texts) {
            if (text != null) {
                String clean = clean(text);
                if (!clean.isEmpty()) {
                    return clean;
                }
            }
        }
        return "";
    }

    /** Text without tags and entities, on one line. */
    static String clean(String text) {
        String withoutTags = text.replaceAll("<[^>]*>", " ");
        return decodeEntities(withoutTags).replaceAll("[\\s\\u00a0\\p{Cc}]+", " ").strip();
    }

    /** The text cut to this length, ending in "…" where it was longer. */
    static String cut(String text, int max) {
        if (text.length() <= max) {
            return text;
        }
        int end = max - 1;
        if (Character.isHighSurrogate(text.charAt(end - 1))) {
            end--;
        }
        return text.substring(0, end).stripTrailing() + "…";
    }

    static String decodeEntities(String text) {
        if (text.indexOf('&') < 0) {
            return text;
        }
        Matcher matcher = ENTITY.matcher(text);
        StringBuilder out = new StringBuilder();
        while (matcher.find()) {
            String name = matcher.group(1);
            String replacement;
            if (name.startsWith("#")) {
                try {
                    int code = name.length() > 1 && (name.charAt(1) == 'x' || name.charAt(1) == 'X')
                            ? Integer.parseInt(name.substring(2), 16) : Integer.parseInt(name.substring(1));
                    replacement = Character.isValidCodePoint(code) && code != 0 ? Character.toString(code)
                            : matcher.group();
                }
                catch (NumberFormatException ex) {
                    replacement = matcher.group();
                }
            }
            else {
                replacement = ENTITIES.getOrDefault(name, matcher.group());
            }
            matcher.appendReplacement(out, Matcher.quoteReplacement(replacement));
        }
        matcher.appendTail(out);
        return out.toString();
    }

    private static Map<String, String> attributes(String text) {
        Map<String, String> attributes = new HashMap<>();
        Matcher matcher = ATTRIBUTE.matcher(text);
        while (matcher.find()) {
            String value = matcher.group(2) != null ? matcher.group(2)
                    : matcher.group(3) != null ? matcher.group(3) : matcher.group(4);
            attributes.putIfAbsent(matcher.group(1).toLowerCase(Locale.ROOT), value);
        }
        return attributes;
    }

    /** An address of the page, relative or absolute, as an http or https address. */
    private static Optional<URI> resolve(URI base, String href) {
        String trimmed = decodeEntities(href).strip();
        if (trimmed.isEmpty() || trimmed.length() > MAX_URL) {
            return Optional.empty();
        }
        try {
            URI resolved = base.resolve(new URI(trimmed.replace(" ", "%20")));
            return checkUrl(resolved.toString());
        }
        catch (URISyntaxException | IllegalArgumentException ex) {
            return Optional.empty();
        }
    }

    /** The page as text, in the charset its server or the page itself names, UTF-8 otherwise. */
    private static String decode(String contentType, byte[] bytes) {
        Charset charset = charset(contentType);
        if (charset == null) {
            String head = new String(bytes, 0, Math.min(bytes.length, 4096), StandardCharsets.ISO_8859_1);
            Matcher meta = Pattern.compile("<meta\\b[^>]*charset[^>]*>", Pattern.CASE_INSENSITIVE).matcher(head);
            if (meta.find()) {
                charset = charset(meta.group());
            }
        }
        return new String(bytes, charset == null ? StandardCharsets.UTF_8 : charset);
    }

    private static Charset charset(String text) {
        if (text == null) {
            return null;
        }
        Matcher matcher = CHARSET.matcher(text);
        if (!matcher.find()) {
            return null;
        }
        try {
            return Charset.forName(matcher.group(1));
        }
        catch (IllegalArgumentException ex) {
            return null;
        }
    }
}
