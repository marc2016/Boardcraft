package app.boardcraft.mcp;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.util.Locale;
import java.util.Optional;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ReadListener;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletInputStream;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import app.boardcraft.accounts.InstanceSettings;

/**
 * In front of the MCP endpoint: answers 404 while assistants are switched off,
 * refuses requests from other sites' pages, demands a bearer token, limits how
 * often and how much, and turns a write tool called with a read-only token into
 * {@code 403 insufficient_scope} so that a client can ask for more.
 */
@Component
class McpEndpointFilter extends OncePerRequestFilter {

    static final String BEARER = "boardcraft.bearer";

    static final int MAX_BODY = 1024 * 1024;

    static final int CALLS_PER_MINUTE = 120;

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private final AccessTokens tokens;

    private final OAuthFlow flow;

    private final InstanceSettings instance;

    private final RateWindows calls;

    McpEndpointFilter(AccessTokens tokens, OAuthFlow flow, InstanceSettings instance, Clock clock) {
        this.tokens = tokens;
        this.flow = flow;
        this.instance = instance;
        this.calls = new RateWindows(clock, Duration.ofMinutes(1), CALLS_PER_MINUTE);
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        if (!this.instance.mcpEnabled()) {
            response.sendError(HttpServletResponse.SC_NOT_FOUND);
            return;
        }
        if (!sameOrigin(request.getHeader(HttpHeaders.ORIGIN))) {
            json(response, HttpServletResponse.SC_FORBIDDEN, "forbidden", "Requests from other sites are refused.");
            return;
        }
        Optional<Bearer> bearer = token(request).flatMap(this.tokens::authenticate);
        if (bearer.isEmpty()) {
            response.setHeader(HttpHeaders.WWW_AUTHENTICATE, challenge(null));
            json(response, HttpServletResponse.SC_UNAUTHORIZED, "invalid_token", "A valid access token is required.");
            return;
        }
        if (!"POST".equals(request.getMethod())) {
            request.setAttribute(BEARER, bearer.get());
            chain.doFilter(request, response);
            return;
        }
        long wait = this.calls.take(bearer.get().tokenId().toString(), 1);
        if (wait > 0) {
            response.setHeader(HttpHeaders.RETRY_AFTER, Long.toString(wait));
            json(response, 429, "rate_limited", "Too many requests. Try again in %d seconds.".formatted(wait));
            return;
        }
        byte[] body = request.getInputStream().readNBytes(MAX_BODY + 1);
        if (body.length > MAX_BODY) {
            json(response, HttpServletResponse.SC_REQUEST_ENTITY_TOO_LARGE, "too_large", "The request is too large.");
            return;
        }
        if (!bearer.get().mayWrite() && callsWriteTool(body)) {
            response.setHeader(HttpHeaders.WWW_AUTHENTICATE, challenge("insufficient_scope"));
            json(response, HttpServletResponse.SC_FORBIDDEN, "insufficient_scope",
                    "This connection may only read boards.");
            return;
        }
        request.setAttribute(BEARER, bearer.get());
        chain.doFilter(new Replayed(request, body), response);
    }

    private String challenge(String error) {
        StringBuilder value = new StringBuilder("Bearer realm=\"boardcraft\"");
        if (error != null) {
            value.append(", error=\"").append(error).append('"');
        }
        value.append(", scope=\"").append(Scopes.DEFAULT).append('"');
        value.append(", resource_metadata=\"")
            .append(this.flow.issuer())
            .append("/.well-known/oauth-protected-resource/mcp\"");
        return value.toString();
    }

    /** No Origin (not a browser) or the app's own: allowed. Anything else could be a page on another site. */
    private boolean sameOrigin(String origin) {
        if (origin == null) {
            return true;
        }
        URI own = URI.create(this.flow.issuer());
        String expected = own.getScheme() + "://" + own.getRawAuthority();
        return origin.toLowerCase(Locale.ROOT).equals(expected.toLowerCase(Locale.ROOT));
    }

    private static Optional<String> token(HttpServletRequest request) {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (header == null || header.length() < 8 || !header.regionMatches(true, 0, "Bearer ", 0, 7)) {
            return Optional.empty();
        }
        return Optional.of(header.substring(7).trim());
    }

    /** Whether the JSON-RPC message, or any in a batch, calls a tool that changes boards. */
    static boolean callsWriteTool(byte[] body) {
        try {
            JsonNode message = JSON.readTree(body);
            if (message.isArray()) {
                for (JsonNode one : message) {
                    if (writes(one)) {
                        return true;
                    }
                }
                return false;
            }
            return writes(message);
        }
        catch (JacksonException ex) {
            return false;
        }
    }

    private static boolean writes(JsonNode message) {
        return message != null && "tools/call".equals(message.path("method").asString(""))
                && McpConfiguration.WRITE_TOOLS.contains(message.path("params").path("name").asString(""));
    }

    private static void json(HttpServletResponse response, int status, String code, String message)
            throws IOException {
        response.setStatus(status);
        response.setContentType("application/json");
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.getWriter()
            .write(JSON.writeValueAsString(java.util.Map.of("error", code, "error_description", message)));
    }

    /** The request with its body read once and offered again to the endpoint. */
    private static final class Replayed extends HttpServletRequestWrapper {

        private final byte[] body;

        Replayed(HttpServletRequest request, byte[] body) {
            super(request);
            this.body = body;
        }

        @Override
        public ServletInputStream getInputStream() {
            InputStream in = new ByteArrayInputStream(this.body);
            return new ServletInputStream() {

                @Override
                public int read() throws IOException {
                    return in.read();
                }

                @Override
                public int read(byte[] b, int off, int len) throws IOException {
                    return in.read(b, off, len);
                }

                @Override
                public boolean isFinished() {
                    return false;
                }

                @Override
                public boolean isReady() {
                    return true;
                }

                @Override
                public void setReadListener(ReadListener listener) {
                    throw new UnsupportedOperationException();
                }
            };
        }

        @Override
        public java.io.BufferedReader getReader() {
            return new java.io.BufferedReader(
                    new java.io.InputStreamReader(new ByteArrayInputStream(this.body), StandardCharsets.UTF_8));
        }

        @Override
        public int getContentLength() {
            return this.body.length;
        }

        @Override
        public long getContentLengthLong() {
            return this.body.length;
        }
    }
}
