package app.boardcraft.config;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

/**
 * The checked settings of an instance. Optional parts are present only when they
 * are configured completely; a setting with an empty value counts as not given.
 */
public record BoardcraftSettings(URI baseUrl, Optional<Oidc> oidc, Optional<Smtp> smtp) {

    public record Oidc(String issuer, String clientId, String clientSecret, String name) {
    }

    public enum SmtpSecurity {

        /** Plain connection that is upgraded to TLS before anything is sent. */
        STARTTLS,
        /** TLS from the first byte. */
        TLS,
        /** No encryption. For a mail server on the same host or network only. */
        NONE

    }

    public record Smtp(String host, int port, Optional<String> username, Optional<String> password,
            SmtpSecurity security, String from) {
    }

    /** Whether the instance is reached over HTTPS, which decides whether cookies are restricted to it. */
    public boolean secure() {
        return "https".equals(this.baseUrl.getScheme());
    }

    /** The origin browsers report for this instance, e.g. {@code https://boards.example.com}. */
    public String origin() {
        return this.baseUrl.toString();
    }

    /** An absolute address inside the web app, for links in emails. */
    public String link(String pathAndQuery) {
        return this.baseUrl + pathAndQuery;
    }

    public static BoardcraftSettings from(BoardcraftProperties properties) {
        return new BoardcraftSettings(baseUrl(properties.baseUrl()), oidc(properties.oidc()),
                smtp(properties.smtp(), properties.mailFrom()));
    }

    private static URI baseUrl(String value) {
        String setting = "BOARDCRAFT_BASE_URL";
        if (isBlank(value)) {
            throw new InvalidSettingException(setting, "is empty. It must be the address under which people "
                    + "reach Boardcraft, for example https://boards.example.com");
        }
        String trimmed = value.strip();
        while (trimmed.endsWith("/")) {
            trimmed = trimmed.substring(0, trimmed.length() - 1);
        }
        URI uri;
        try {
            uri = new URI(trimmed);
        }
        catch (URISyntaxException ex) {
            throw new InvalidSettingException(setting, "is not a valid address: " + value);
        }
        boolean http = "http".equals(uri.getScheme()) || "https".equals(uri.getScheme());
        if (!http || isBlank(uri.getHost())) {
            throw new InvalidSettingException(setting,
                    "must start with http:// or https:// and name a host, but is: " + value);
        }
        if (!isBlank(uri.getPath()) || uri.getQuery() != null || uri.getFragment() != null
                || uri.getUserInfo() != null) {
            throw new InvalidSettingException(setting,
                    "must not contain a path, a query or user information, but is: " + value);
        }
        return uri;
    }

    private static Optional<Oidc> oidc(BoardcraftProperties.Oidc oidc) {
        if (oidc == null) {
            return Optional.empty();
        }
        List<String> missing = new ArrayList<>();
        if (isBlank(oidc.issuer())) {
            missing.add("BOARDCRAFT_OIDC_ISSUER");
        }
        if (isBlank(oidc.clientId())) {
            missing.add("BOARDCRAFT_OIDC_CLIENT_ID");
        }
        if (isBlank(oidc.clientSecret())) {
            missing.add("BOARDCRAFT_OIDC_CLIENT_SECRET");
        }
        if (missing.size() == 3) {
            return Optional.empty();
        }
        if (!missing.isEmpty()) {
            throw new InvalidSettingException(String.join(" and ", missing),
                    "must be set as well: the OIDC provider needs BOARDCRAFT_OIDC_ISSUER, "
                            + "BOARDCRAFT_OIDC_CLIENT_ID and BOARDCRAFT_OIDC_CLIENT_SECRET, or none of them");
        }
        String name = isBlank(oidc.name()) ? "Single sign-on" : oidc.name().strip();
        return Optional.of(new Oidc(oidc.issuer().strip(), oidc.clientId().strip(), oidc.clientSecret(), name));
    }

    private static Optional<Smtp> smtp(BoardcraftProperties.Smtp smtp, String from) {
        if (smtp == null || isBlank(smtp.host())) {
            return Optional.empty();
        }
        if (isBlank(from)) {
            throw new InvalidSettingException("BOARDCRAFT_MAIL_FROM",
                    "must be set when BOARDCRAFT_SMTP_HOST is: it is the sender address of the messages");
        }
        SmtpSecurity security = SmtpSecurity.STARTTLS;
        if (!isBlank(smtp.security())) {
            try {
                security = SmtpSecurity.valueOf(smtp.security().strip().toUpperCase(Locale.ROOT));
            }
            catch (IllegalArgumentException ex) {
                throw new InvalidSettingException("BOARDCRAFT_SMTP_SECURITY",
                        "must be starttls, tls or none, but is: " + smtp.security());
            }
        }
        int port = smtp.port() != null ? smtp.port() : (security == SmtpSecurity.TLS ? 465 : 587);
        return Optional.of(new Smtp(smtp.host().strip(), port, optional(smtp.username()), optional(smtp.password()),
                security, from.strip()));
    }

    private static Optional<String> optional(String value) {
        return isBlank(value) ? Optional.empty() : Optional.of(value);
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
