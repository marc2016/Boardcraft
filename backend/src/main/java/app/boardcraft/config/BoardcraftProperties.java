package app.boardcraft.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * The settings of an instance as they are given, usually through environment
 * variables such as {@code BOARDCRAFT_BASE_URL}. {@link BoardcraftSettings} holds
 * them checked and ready to use.
 */
@ConfigurationProperties("boardcraft")
public record BoardcraftProperties(String baseUrl, String mailFrom, Oidc oidc, Smtp smtp, String filesDir, S3 s3) {

    public record Oidc(String issuer, String clientId, String clientSecret, String name) {
    }

    public record Smtp(String host, Integer port, String username, String password, String security) {
    }

    public record S3(String endpoint, String region, String bucket, String accessKey, String secretKey,
            Boolean pathStyle, String publicEndpoint) {
    }
}
