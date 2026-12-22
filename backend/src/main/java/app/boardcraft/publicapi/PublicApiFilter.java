package app.boardcraft.publicapi;

import java.io.BufferedReader;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ReadListener;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletInputStream;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.json.JsonMapper;

import app.boardcraft.accounts.InstanceSettings;
import app.boardcraft.mcp.AccessTokens;
import app.boardcraft.mcp.Bearer;
import app.boardcraft.mcp.TokenCalls;

/**
 * In front of the public API: answers 404 while it is switched off, lets the
 * description and the Swagger page through, demands a bearer token for
 * everything else, and limits how often and how much.
 */
class PublicApiFilter extends OncePerRequestFilter {

    /** The request attribute that holds the {@link Bearer} of the token. */
    static final String BEARER = "boardcraft.api.bearer";

    static final int MAX_BODY = 1024 * 1024;

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private final AccessTokens tokens;

    private final InstanceSettings instance;

    private final TokenCalls calls;

    PublicApiFilter(AccessTokens tokens, InstanceSettings instance, TokenCalls calls) {
        this.tokens = tokens;
        this.instance = instance;
        this.calls = calls;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        if (!this.instance.apiEnabled()) {
            problem(response, HttpStatus.NOT_FOUND, "not_found", "The public API is switched off on this server.");
            return;
        }
        response.setHeader(HttpHeaders.CACHE_CONTROL, "no-store");
        if (PublicApiDocs.isDocs(request.getRequestURI().substring(request.getContextPath().length()))) {
            chain.doFilter(request, response);
            return;
        }
        Optional<Bearer> bearer = token(request).flatMap(this.tokens::authenticate);
        if (bearer.isEmpty()) {
            response.setHeader(HttpHeaders.WWW_AUTHENTICATE, "Bearer realm=\"boardcraft\"");
            problem(response, HttpStatus.UNAUTHORIZED, "unauthorized", "A valid access token is required.");
            return;
        }
        long wait = this.calls.take(bearer.get());
        if (wait > 0) {
            response.setHeader(HttpHeaders.RETRY_AFTER, Long.toString(wait));
            problem(response, HttpStatus.TOO_MANY_REQUESTS, "rate_limited",
                    "Too many requests. Try again in %d seconds.".formatted(wait));
            return;
        }
        request.setAttribute(BEARER, bearer.get());
        if (request.getContentLengthLong() == 0 || "GET".equals(request.getMethod())) {
            chain.doFilter(request, response);
            return;
        }
        byte[] body = request.getInputStream().readNBytes(MAX_BODY + 1);
        if (body.length > MAX_BODY) {
            problem(response, HttpStatus.CONTENT_TOO_LARGE, "too_large", "The request is larger than 1 MB.");
            return;
        }
        chain.doFilter(new Replayed(request, body), response);
    }

    private static Optional<String> token(HttpServletRequest request) {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (header == null || header.length() < 8 || !header.regionMatches(true, 0, "Bearer ", 0, 7)) {
            return Optional.empty();
        }
        return Optional.of(header.substring(7).trim());
    }

    static void problem(HttpServletResponse response, HttpStatus status, String code, String detail)
            throws IOException {
        response.setStatus(status.value());
        response.setContentType("application/problem+json");
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("type", "about:blank");
        body.put("title", status.getReasonPhrase());
        body.put("status", status.value());
        body.put("detail", detail);
        body.put("code", code);
        response.getWriter().write(JSON.writeValueAsString(body));
    }

    /** The request with its body read once and offered again to the controller. */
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
        public BufferedReader getReader() {
            return new BufferedReader(new InputStreamReader(new ByteArrayInputStream(this.body), StandardCharsets.UTF_8));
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
