package app.boardcraft;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.gen.RSAKeyGenerator;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

/**
 * An OIDC provider for tests, small enough to read: it describes itself, lets
 * whoever the test says is sitting at the browser "sign in" without a form, and
 * exchanges the resulting code for a signed ID token.
 */
final class FakeOidcProvider implements AutoCloseable {

    static final String CLIENT_ID = "boardcraft";

    static final String CLIENT_SECRET = "a-client-secret";

    /** The person who signs in at the provider next. */
    record Person(String subject, String email, String name) {
    }

    private record Grant(Person person, String nonce) {
    }

    private final HttpServer server;

    private final RSAKey key;

    private final Map<String, Grant> grants = new ConcurrentHashMap<>();

    private volatile Person person;

    FakeOidcProvider() {
        try {
            this.key = new RSAKeyGenerator(2048).keyID("test-key").generate();
            this.server = HttpServer.create(new InetSocketAddress("localhost", 0), 0);
        }
        catch (JOSEException | IOException ex) {
            throw new IllegalStateException(ex);
        }
        this.server.createContext("/.well-known/openid-configuration", (exchange) -> respond(exchange, 200, """
                {
                  "issuer": "%1$s",
                  "authorization_endpoint": "%1$s/authorize",
                  "token_endpoint": "%1$s/token",
                  "jwks_uri": "%1$s/keys",
                  "response_types_supported": ["code"],
                  "subject_types_supported": ["public"],
                  "id_token_signing_alg_values_supported": ["RS256"],
                  "token_endpoint_auth_methods_supported": ["client_secret_basic"]
                }
                """.formatted(issuer())));
        this.server.createContext("/keys", (exchange) -> respond(exchange, 200, new JWKSet(this.key).toString()));
        this.server.createContext("/authorize", this::authorize);
        this.server.createContext("/token", this::token);
        this.server.start();
    }

    String issuer() {
        return "http://localhost:" + this.server.getAddress().getPort();
    }

    void personAtTheBrowser(Person person) {
        this.person = person;
    }

    /** The provider's sign-in page: no form, the person is taken from the test, and the browser is sent back. */
    private void authorize(HttpExchange exchange) throws IOException {
        Map<String, String> query = parameters(exchange.getRequestURI().getRawQuery());
        if (!CLIENT_ID.equals(query.get("client_id")) || !"code".equals(query.get("response_type"))) {
            respond(exchange, 400, "{\"error\":\"invalid_request\"}");
            return;
        }
        String code = UUID.randomUUID().toString();
        this.grants.put(code, new Grant(this.person, query.get("nonce")));
        exchange.getResponseHeaders()
            .add("Location", query.get("redirect_uri") + "?code=" + code + "&state=" + query.get("state"));
        exchange.sendResponseHeaders(302, -1);
        exchange.close();
    }

    private void token(HttpExchange exchange) throws IOException {
        Map<String, String> form = parameters(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
        Grant grant = this.grants.remove(form.getOrDefault("code", ""));
        if (grant == null) {
            respond(exchange, 400, "{\"error\":\"invalid_grant\"}");
            return;
        }
        Date now = new Date();
        JWTClaimsSet.Builder claims = new JWTClaimsSet.Builder().issuer(issuer())
            .subject(grant.person().subject())
            .audience(CLIENT_ID)
            .issueTime(now)
            .expirationTime(new Date(now.getTime() + 300_000))
            .claim("nonce", grant.nonce());
        if (grant.person().email() != null) {
            claims.claim("email", grant.person().email()).claim("email_verified", true);
        }
        if (grant.person().name() != null) {
            claims.claim("name", grant.person().name());
        }
        SignedJWT idToken = new SignedJWT(new JWSHeader.Builder(JWSAlgorithm.RS256).keyID(this.key.getKeyID()).build(),
                claims.build());
        try {
            idToken.sign(new RSASSASigner(this.key));
        }
        catch (JOSEException ex) {
            throw new IllegalStateException(ex);
        }
        respond(exchange, 200, """
                {"access_token": "%s", "token_type": "Bearer", "expires_in": 300, "id_token": "%s"}
                """.formatted(UUID.randomUUID(), idToken.serialize()));
    }

    private static Map<String, String> parameters(String encoded) {
        Map<String, String> parameters = new HashMap<>();
        if (encoded == null || encoded.isEmpty()) {
            return parameters;
        }
        for (String pair : encoded.split("&")) {
            int equals = pair.indexOf('=');
            String name = equals < 0 ? pair : pair.substring(0, equals);
            String value = equals < 0 ? "" : pair.substring(equals + 1);
            parameters.put(URLDecoder.decode(name, StandardCharsets.UTF_8),
                    URLDecoder.decode(value, StandardCharsets.UTF_8));
        }
        return parameters;
    }

    private static void respond(HttpExchange exchange, int status, String json) throws IOException {
        byte[] body = json.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().add("Content-Type", "application/json");
        exchange.sendResponseHeaders(status, body.length);
        exchange.getResponseBody().write(body);
        exchange.close();
    }

    /** The path and query of an address, to follow a redirect to this provider or back to the application. */
    static String pathAndQuery(String address) {
        URI uri = URI.create(address);
        return uri.getRawPath() + (uri.getRawQuery() != null ? "?" + uri.getRawQuery() : "");
    }

    @Override
    public void close() {
        this.server.stop(0);
    }
}
