package app.boardcraft.mcp;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.InetAddress;
import java.net.ProxySelector;
import java.net.URI;
import java.net.URISyntaxException;
import java.net.UnknownHostException;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import app.boardcraft.images.BoardImages;
import app.boardcraft.mcp.BoardTools.ToolError;

/**
 * Fetches an image from an address an assistant names, for an image element.
 * The address is chosen by a model, so the server keeps away from its own
 * machine and the networks behind it: only {@code https} on the public
 * internet, also after each redirect, and no more than an upload may hold.
 */
@Component
public class ImageFetch {

    static final int MOST_REDIRECTS = 3;

    static final Duration TIMEOUT = Duration.ofSeconds(10);

    private final HttpClient http = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(5))
        .followRedirects(HttpClient.Redirect.NEVER)
        .proxy(ProxySelector.getDefault())
        .build();

    private final boolean privateAddresses;

    private final AddressCheck addresses;

    /** @param privateAddresses whether addresses inside the network and plain http are fetched too; for tests */
    public ImageFetch(@Value("${boardcraft.assistant.private-images:false}") boolean privateAddresses,
            AddressCheck addresses) {
        this.privateAddresses = privateAddresses;
        this.addresses = addresses;
    }

    /**
     * The bytes at the address.
     * @throws ToolError when the address is not allowed, does not answer in time, or holds too much
     */
    public byte[] fetch(String address) {
        long deadline = System.nanoTime() + TIMEOUT.toNanos();
        URI uri = parse(address);
        try {
            for (int hop = 0; hop <= MOST_REDIRECTS; hop++) {
                requireAllowed(uri);
                HttpResponse<InputStream> answer = this.http.send(HttpRequest.newBuilder(uri)
                    .timeout(left(deadline))
                    .header("Accept", "image/*")
                    .GET()
                    .build(), HttpResponse.BodyHandlers.ofInputStream());
                int status = answer.statusCode();
                if (status == 200) {
                    return read(answer.body(), deadline);
                }
                answer.body().close();
                String location = answer.headers().firstValue("Location").orElse(null);
                if (status / 100 != 3 || location == null) {
                    throw new ToolError("The address %s answered with status %d, not with an image.".formatted(address,
                            status));
                }
                uri = uri.resolve(location);
            }
            throw new ToolError("The address %s redirects too often.".formatted(address));
        }
        catch (IOException | IllegalArgumentException ex) {
            throw new ToolError("The image at %s could not be fetched.".formatted(address));
        }
        catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new ToolError("The image at %s could not be fetched.".formatted(address));
        }
    }

    private static URI parse(String address) {
        try {
            if (address == null || address.length() > 2_000) {
                throw new URISyntaxException("", "too long");
            }
            return new URI(address.strip());
        }
        catch (URISyntaxException ex) {
            throw new ToolError("\"%s\" is not an address.".formatted(address));
        }
    }

    private void requireAllowed(URI uri) {
        if (uri.getHost() == null || uri.getRawUserInfo() != null) {
            throw new ToolError("\"%s\" is not an address of an image.".formatted(uri));
        }
        if (this.privateAddresses) {
            if (!"https".equals(uri.getScheme()) && !"http".equals(uri.getScheme())) {
                throw new ToolError("Only https addresses can be fetched.");
            }
            return;
        }
        if (!"https".equals(uri.getScheme()) || (uri.getPort() != -1 && uri.getPort() != 443)) {
            throw new ToolError("Only https addresses on the usual port can be fetched.");
        }
        try {
            for (InetAddress resolved : InetAddress.getAllByName(uri.getHost())) {
                if (!this.addresses.isPublic(resolved)) {
                    throw new ToolError("The address %s is not on the public internet and cannot be reached."
                        .formatted(uri.getHost()));
                }
            }
        }
        catch (UnknownHostException ex) {
            throw new ToolError("The host %s is not known.".formatted(uri.getHost()));
        }
    }

    private static Duration left(long deadline) {
        long nanos = deadline - System.nanoTime();
        if (nanos <= 0) {
            throw new ToolError("The image took too long to fetch.");
        }
        return Duration.ofNanos(nanos);
    }

    private static byte[] read(InputStream stream, long deadline) throws IOException {
        try (InputStream body = stream) {
            ByteArrayOutputStream bytes = new ByteArrayOutputStream();
            byte[] buffer = new byte[64 * 1024];
            int read;
            while ((read = body.read(buffer)) >= 0) {
                bytes.write(buffer, 0, read);
                if (bytes.size() > BoardImages.MAX_SIZE) {
                    throw new ToolError("The image is larger than 10 MB.");
                }
                left(deadline);
            }
            return bytes.toByteArray();
        }
    }
}
