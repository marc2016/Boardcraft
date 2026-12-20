package app.boardcraft.links;

import java.io.IOException;
import java.io.InputStream;
import java.net.InetAddress;
import java.net.URI;
import java.net.URISyntaxException;
import java.net.UnknownHostException;
import java.util.Arrays;
import java.util.Locale;
import java.util.Optional;

import org.apache.hc.client5.http.DnsResolver;
import org.apache.hc.client5.http.SystemDefaultDnsResolver;
import org.apache.hc.client5.http.classic.methods.HttpGet;
import org.apache.hc.client5.http.config.ConnectionConfig;
import org.apache.hc.client5.http.config.RequestConfig;
import org.apache.hc.client5.http.impl.classic.CloseableHttpClient;
import org.apache.hc.client5.http.impl.classic.HttpClients;
import org.apache.hc.client5.http.impl.io.PoolingHttpClientConnectionManagerBuilder;
import org.apache.hc.core5.http.ClassicHttpResponse;
import org.apache.hc.core5.http.Header;
import org.apache.hc.core5.http.HttpEntity;
import org.apache.hc.core5.util.Timeout;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Fetches pages and pictures of the public internet for link previews, and
 * nothing else: names are resolved by a resolver that refuses every address
 * that is not public, and the connection goes to exactly the addresses it
 * returned, so that a name cannot be made to point elsewhere between the
 * check and the request. Only ports 80 and 443 are asked, redirects are
 * followed by hand with the same checks, and every answer is cut at a size.
 */
final class SafeFetcher implements AutoCloseable {

    /** What was fetched: the final address, the type the server named, and the bytes. */
    record Fetched(URI uri, String contentType, byte[] body) {
    }

    static final int MAX_REDIRECTS = 4;

    private static final Logger log = LoggerFactory.getLogger(SafeFetcher.class);

    private static final String USER_AGENT = "Mozilla/5.0 (compatible; Boardcraft link preview)";

    private final boolean allowPrivate;

    private final CloseableHttpClient client;

    /** @param allowPrivate also private addresses and any port: only for tests against a local server */
    SafeFetcher(int timeoutMillis, boolean allowPrivate) {
        this.allowPrivate = allowPrivate;
        Timeout timeout = Timeout.ofMilliseconds(timeoutMillis);
        DnsResolver resolver = new PublicOnlyResolver(allowPrivate);
        this.client = HttpClients.custom()
            .setConnectionManager(PoolingHttpClientConnectionManagerBuilder.create()
                .setDnsResolver(resolver)
                .setDefaultConnectionConfig(
                        ConnectionConfig.custom().setConnectTimeout(timeout).setSocketTimeout(timeout).build())
                .build())
            .setDefaultRequestConfig(RequestConfig.custom()
                .setResponseTimeout(timeout)
                .setConnectionRequestTimeout(timeout)
                .setRedirectsEnabled(false)
                .build())
            .disableRedirectHandling()
            .disableAutomaticRetries()
            .disableCookieManagement()
            .disableAuthCaching()
            .setUserAgent(USER_AGENT)
            .build();
    }

    /** The answer at this address, following redirects, or empty if it was refused, failed or was too large. */
    Optional<Fetched> fetch(URI start, String accept, int maxBytes) {
        URI uri = start;
        for (int hop = 0; hop <= MAX_REDIRECTS; hop++) {
            if (!allowed(uri)) {
                return Optional.empty();
            }
            HttpGet get = new HttpGet(uri);
            get.setHeader("Accept", accept);
            get.setHeader("Accept-Language", "en;q=0.8, *;q=0.5");
            try {
                URI current = uri;
                Step step = this.client.execute(get, (response) -> step(current, response, maxBytes));
                if (step.fetched() != null) {
                    return Optional.of(step.fetched());
                }
                if (step.next() == null) {
                    return Optional.empty();
                }
                uri = step.next();
            }
            catch (IOException | RuntimeException ex) {
                log.debug("A link preview could not be fetched from {}: {}", uri.getHost(), ex.getMessage());
                return Optional.empty();
            }
        }
        return Optional.empty();
    }

    private record Step(Fetched fetched, URI next) {
    }

    private static Step step(URI uri, ClassicHttpResponse response, int maxBytes) throws IOException {
        int status = response.getCode();
        HttpEntity entity = response.getEntity();
        if (status >= 300 && status < 400 && status != 304) {
            Header location = response.getFirstHeader("Location");
            if (location == null) {
                return new Step(null, null);
            }
            try {
                return new Step(null, uri.resolve(new URI(location.getValue().strip())));
            }
            catch (URISyntaxException | IllegalArgumentException ex) {
                return new Step(null, null);
            }
        }
        if (status != 200 || entity == null) {
            return new Step(null, null);
        }
        long declared = entity.getContentLength();
        if (declared > maxBytes) {
            return new Step(null, null);
        }
        byte[] body;
        try (InputStream in = entity.getContent()) {
            body = in.readNBytes(maxBytes + 1);
        }
        String type = entity.getContentType() == null ? "" : entity.getContentType();
        if (body.length > maxBytes) {
            // A page is read only as far as its head matters; a picture that is too large is no picture.
            return type.toLowerCase(Locale.ROOT).contains("html")
                    ? new Step(new Fetched(uri, type, Arrays.copyOf(body, maxBytes)), null)
                    : new Step(null, null);
        }
        return new Step(new Fetched(uri, type, body), null);
    }

    /** Whether an address may be asked at all: http or https, no user info, and the usual ports. */
    boolean allowed(URI uri) {
        String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
        if (!(scheme.equals("http") || scheme.equals("https")) || uri.getHost() == null
                || uri.getRawUserInfo() != null) {
            return false;
        }
        if (this.allowPrivate) {
            return true;
        }
        int port = uri.getPort();
        if (!(port == -1 || port == 80 || port == 443)) {
            return false;
        }
        // An address written as numbers is checked here already; names are checked when they are resolved.
        String host = uri.getHost();
        if (host.startsWith("[") || host.matches("[0-9.]+")) {
            try {
                return PublicAddresses.isPublic(InetAddress.getByName(host));
            }
            catch (UnknownHostException ex) {
                return false;
            }
        }
        return true;
    }

    @Override
    public void close() throws IOException {
        this.client.close();
    }

    /** Resolves names as the system does, and refuses any name with an address that is not public. */
    static final class PublicOnlyResolver implements DnsResolver {

        private final boolean allowPrivate;

        PublicOnlyResolver(boolean allowPrivate) {
            this.allowPrivate = allowPrivate;
        }

        @Override
        public InetAddress[] resolve(String host) throws UnknownHostException {
            InetAddress[] addresses = SystemDefaultDnsResolver.INSTANCE.resolve(host);
            if (!this.allowPrivate) {
                for (InetAddress address : addresses) {
                    if (!PublicAddresses.isPublic(address)) {
                        throw new UnknownHostException("Not a public address: " + host);
                    }
                }
            }
            return addresses;
        }

        @Override
        public String resolveCanonicalHostname(String host) throws UnknownHostException {
            return host;
        }
    }
}
