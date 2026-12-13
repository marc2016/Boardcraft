package app.boardcraft.miro;

import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Miro's rich text as plain text: paragraphs, line breaks and list entries
 * become lines, entities are decoded, every other tag is dropped.
 */
final class MiroText {

    private static final Pattern BREAKS = Pattern.compile(
            "(?i)<br\\s*/?>|</p\\s*>|</li\\s*>|</div\\s*>|</h[1-6]\\s*>|</ul\\s*>|</ol\\s*>");

    private static final Pattern TAGS = Pattern.compile("<[^>]*>");

    private static final Pattern ENTITIES = Pattern.compile("&(#[0-9]{1,7}|#[xX][0-9a-fA-F]{1,6}|[a-zA-Z]{2,8});");

    private static final Map<String, String> NAMED = Map.of("amp", "&", "lt", "<", "gt", ">", "quot", "\"", "apos",
            "'", "nbsp", " ", "ndash", "–", "mdash", "—", "hellip", "…");

    private MiroText() {
    }

    static String plain(String html) {
        if (html == null || html.isEmpty()) {
            return "";
        }
        String text = BREAKS.matcher(html).replaceAll("\n");
        text = TAGS.matcher(text).replaceAll("");
        text = decode(text).replace("\r", "").replace("\u00a0", " ");
        // Lines without trailing spaces, at most one empty line in a row, none at the ends.
        StringBuilder out = new StringBuilder();
        int empty = 0;
        for (String line : text.split("\n", -1)) {
            String stripped = line.stripTrailing();
            if (stripped.isBlank()) {
                empty++;
                continue;
            }
            if (!out.isEmpty()) {
                out.append(empty > 0 ? "\n\n" : "\n");
            }
            empty = 0;
            out.append(stripped);
        }
        return out.toString();
    }

    /** Plain text in one line, as for the label of an arrow. */
    static String oneLine(String html) {
        return plain(html).replaceAll("\\s*\n\\s*", " ").strip();
    }

    /** The text cut to at most this many characters, without splitting a surrogate pair. */
    static String cut(String text, int max) {
        if (text.length() <= max) {
            return text;
        }
        int end = max;
        if (Character.isHighSurrogate(text.charAt(end - 1))) {
            end--;
        }
        return text.substring(0, end);
    }

    private static String decode(String text) {
        Matcher matcher = ENTITIES.matcher(text);
        StringBuilder out = new StringBuilder();
        while (matcher.find()) {
            String entity = matcher.group(1);
            String replacement;
            if (entity.startsWith("#x") || entity.startsWith("#X")) {
                replacement = codePoint(Integer.parseInt(entity.substring(2), 16), matcher.group());
            }
            else if (entity.startsWith("#")) {
                replacement = codePoint(Integer.parseInt(entity.substring(1)), matcher.group());
            }
            else {
                replacement = NAMED.getOrDefault(entity, matcher.group());
            }
            matcher.appendReplacement(out, Matcher.quoteReplacement(replacement));
        }
        matcher.appendTail(out);
        return out.toString();
    }

    private static String codePoint(int value, String original) {
        if (value == 0 || !Character.isValidCodePoint(value) || (value >= 0xd800 && value <= 0xdfff)) {
            return original;
        }
        return new String(Character.toChars(value));
    }
}
