package app.boardcraft.accounts;

import java.util.List;

import app.boardcraft.web.ApiException;

/** The languages of Boardcraft, as the web app knows them. */
public final class Languages {

    /** The languages, by their code; English first, as the fallback. */
    public static final List<String> SUPPORTED = List.of("en", "de", "fr", "es", "it", "nl", "pl", "pt");

    /** The language for texts when a person has none. */
    public static final String FALLBACK = "en";

    private Languages() {
    }

    /** A chosen language, or null for none; anything else is refused. */
    public static String checked(String language) {
        if (language == null || language.isBlank()) {
            return null;
        }
        if (!SUPPORTED.contains(language)) {
            throw ApiException.badRequest("invalid_language", "This language is not offered.");
        }
        return language;
    }

    /** A language sent along without being chosen, such as at registration: unknown ones are dropped. */
    public static String known(String language) {
        return language != null && SUPPORTED.contains(language) ? language : null;
    }
}
