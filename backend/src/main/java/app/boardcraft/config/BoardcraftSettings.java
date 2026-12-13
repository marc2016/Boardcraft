package app.boardcraft.config;

import java.net.URI;
import java.net.URISyntaxException;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

/**
 * The checked settings of an instance. Optional parts are present only when they
 * are configured completely; a setting with an empty value counts as not given.
 */
public record BoardcraftSettings(URI baseUrl, Optional<Oidc> oidc, Optional<Smtp> smtp, Optional<Files> files) {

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

    /** Where uploaded files are kept: one of the two, never both. */
    public sealed interface Files permits Folder, S3 {
    }

    /** A folder of the server's own file system. */
    public record Folder(Path path) implements Files {
    }

    /**
     * A bucket of an S3-compatible object store. {@code publicEndpoint} is where
     * browsers reach the store, for signed addresses of videos; it is the endpoint
     * unless {@code BOARDCRAFT_S3_PUBLIC_ENDPOINT} names another.
     */
    public record S3(URI endpoint, String region, String bucket, String accessKey, String secretKey,
            boolean pathStyle, URI publicEndpoint) implements Files {

        @Override
        public String toString() {
            // Never the secret key in a log line.
            return "S3[endpoint=" + this.endpoint + ", region=" + this.region + ", bucket=" + this.bucket + "]";
        }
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
                smtp(properties.smtp(), properties.mailFrom()), files(properties.filesDir(), properties.s3()));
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

    private static Optional<Files> files(String folder, BoardcraftProperties.S3 s3) {
        Optional<S3> bucket = s3(s3);
        if (isBlank(folder)) {
            return bucket.map(Files.class::cast);
        }
        if (bucket.isPresent()) {
            throw new InvalidSettingException("BOARDCRAFT_FILES_DIR and BOARDCRAFT_S3_ENDPOINT",
                    "are both set, but only one kind of storage for files can be used. Set BOARDCRAFT_FILES_DIR "
                            + "to an empty value to keep files in the S3 store, or remove the BOARDCRAFT_S3_ settings");
        }
        Path path;
        try {
            path = Path.of(folder.strip()).toAbsolutePath().normalize();
        }
        catch (RuntimeException ex) {
            throw new InvalidSettingException("BOARDCRAFT_FILES_DIR", "is not a valid folder: " + folder);
        }
        return Optional.of(new Folder(path));
    }

    private static Optional<S3> s3(BoardcraftProperties.S3 s3) {
        if (s3 == null) {
            return Optional.empty();
        }
        List<String> missing = new ArrayList<>();
        if (isBlank(s3.endpoint())) {
            missing.add("BOARDCRAFT_S3_ENDPOINT");
        }
        if (isBlank(s3.bucket())) {
            missing.add("BOARDCRAFT_S3_BUCKET");
        }
        if (isBlank(s3.accessKey())) {
            missing.add("BOARDCRAFT_S3_ACCESS_KEY");
        }
        if (isBlank(s3.secretKey())) {
            missing.add("BOARDCRAFT_S3_SECRET_KEY");
        }
        if (missing.size() == 4) {
            return Optional.empty();
        }
        if (!missing.isEmpty()) {
            throw new InvalidSettingException(String.join(" and ", missing),
                    "must be set as well: the S3 store needs BOARDCRAFT_S3_ENDPOINT, BOARDCRAFT_S3_BUCKET, "
                            + "BOARDCRAFT_S3_ACCESS_KEY and BOARDCRAFT_S3_SECRET_KEY, or none of them");
        }
        URI endpoint = address("BOARDCRAFT_S3_ENDPOINT", s3.endpoint());
        URI publicEndpoint = isBlank(s3.publicEndpoint()) ? endpoint
                : address("BOARDCRAFT_S3_PUBLIC_ENDPOINT", s3.publicEndpoint());
        String region = isBlank(s3.region()) ? "us-east-1" : s3.region().strip();
        boolean pathStyle = s3.pathStyle() == null || s3.pathStyle();
        return Optional.of(new S3(endpoint, region, s3.bucket().strip(), s3.accessKey().strip(), s3.secretKey(),
                pathStyle, publicEndpoint));
    }

    private static URI address(String setting, String value) {
        URI address;
        try {
            address = new URI(value.strip());
        }
        catch (URISyntaxException ex) {
            throw new InvalidSettingException(setting, "is not a valid address: " + value);
        }
        if (!("http".equals(address.getScheme()) || "https".equals(address.getScheme()))
                || isBlank(address.getHost())) {
            throw new InvalidSettingException(setting,
                    "must start with http:// or https:// and name a host, but is: " + value);
        }
        return address;
    }

    private static Optional<String> optional(String value) {
        return isBlank(value) ? Optional.empty() : Optional.of(value);
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
