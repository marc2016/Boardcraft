package app.boardcraft.accounts;

import java.util.Locale;
import java.util.ResourceBundle;

/**
 * The texts of the emails Boardcraft sends, in each language. They live in
 * {@code mail/mails_<language>.properties}; {@code mail/mails.properties} holds
 * the English ones, which also stand in for a missing language or text.
 */
public final class MailTexts {

    private static final ResourceBundle.Control NO_FALLBACK = ResourceBundle.Control
        .getNoFallbackControl(ResourceBundle.Control.FORMAT_PROPERTIES);

    private MailTexts() {
    }

    /** The text with the key in the language, null meaning English, with the values put in. */
    public static String text(String language, String key, Object... values) {
        String lang = language != null ? language : Languages.FALLBACK;
        ResourceBundle bundle = ResourceBundle.getBundle("mail/mails", Locale.forLanguageTag(lang), NO_FALLBACK);
        return bundle.getString(key).formatted(values);
    }
}
