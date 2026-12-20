package app.boardcraft.links;

import java.io.IOException;
import java.net.URI;
import java.util.Optional;
import java.util.UUID;

import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import app.boardcraft.boards.BoardAccess;
import app.boardcraft.boards.Role;
import app.boardcraft.images.BoardImages;
import app.boardcraft.web.ApiException;

/**
 * Turns an address into what a link card shows: the server reads the page
 * once, safely (see {@link SafeFetcher}), and keeps its preview picture and
 * icon as images of the board, so that browsers never load the linked site.
 * A page that cannot be read is no failure: the card then shows its domain.
 */
@Service
public class LinkPreviews {

    /** The most of a page that is read: its head is at the beginning. */
    static final int MAX_PAGE = 1024 * 1024;

    /** The largest preview picture that is kept. */
    static final int MAX_PICTURE = 2 * 1024 * 1024;

    /** The largest icon that is kept. */
    static final int MAX_ICON = 200 * 1024;

    /** How many icons are tried at most. */
    private static final int MAX_ICON_TRIES = 3;

    /** How long one preview may take in all, in milliseconds; later pictures are left out. */
    private static final long BUDGET = 12_000;

    private static final Logger log = LoggerFactory.getLogger(LinkPreviews.class);

    /** What a link card is made from. Texts are empty and pictures null where the page gave none. */
    public record Resolved(String url, String title, String description, String site, UUID image, String favicon) {
    }

    private final BoardAccess access;

    private final BoardImages images;

    private final boolean enabled;

    private final SafeFetcher fetcher;

    LinkPreviews(BoardAccess access, BoardImages images,
            @Value("${boardcraft.links.previews:true}") boolean enabled,
            @Value("${boardcraft.links.allow-private:false}") boolean allowPrivate,
            @Value("${boardcraft.links.timeout-ms:5000}") int timeoutMillis) {
        this.access = access;
        this.images = images;
        this.enabled = enabled;
        this.fetcher = new SafeFetcher(timeoutMillis, allowPrivate);
    }

    /** @throws ApiException {@code not_a_link} for anything but an http or https address */
    public Resolved resolve(UUID boardId, UUID accountId, String url) {
        this.access.require(boardId, accountId, Role.EDITOR);
        URI uri = LinkPages.checkUrl(url)
            .orElseThrow(() -> ApiException.badRequest("not_a_link", "Only web addresses can be added."));
        String kept = uri.toString();
        String site = LinkPages.siteOf(uri);
        if (!this.enabled) {
            return new Resolved(kept, "", "", site, null, null);
        }
        long until = System.currentTimeMillis() + BUDGET;
        Optional<SafeFetcher.Fetched> page = this.fetcher.fetch(uri,
                "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5", MAX_PAGE);
        if (page.isEmpty() || !isHtml(page.get().contentType())) {
            return new Resolved(kept, "", "", site, null, null);
        }
        LinkPages.Page read = LinkPages.read(page.get().uri(), page.get().contentType(), page.get().body());
        UUID image = null;
        if (this.images.available() && read.image() != null) {
            image = keep(boardId, accountId, read.image(), MAX_PICTURE);
        }
        String favicon = null;
        int tries = 0;
        for (URI icon : read.icons()) {
            if (favicon != null || tries++ >= MAX_ICON_TRIES || System.currentTimeMillis() >= until) {
                break;
            }
            favicon = this.fetcher.fetch(icon, "image/*", MAX_ICON)
                .flatMap((fetched) -> Favicons.small(fetched.body()))
                .orElse(null);
        }
        return new Resolved(kept, read.title(), read.description(), read.site(), image, favicon);
    }

    private static boolean isHtml(String contentType) {
        String type = contentType == null ? "" : contentType.toLowerCase(java.util.Locale.ROOT);
        return type.isEmpty() || type.contains("html");
    }

    /** The picture at this address, kept as an image of the board, or null if it is none that is kept. */
    private UUID keep(UUID boardId, UUID accountId, URI address, int max) {
        Optional<SafeFetcher.Fetched> fetched = this.fetcher.fetch(address, "image/*", max);
        if (fetched.isEmpty() || BoardImages.raster(fetched.get().body()).isEmpty()) {
            return null;
        }
        try {
            return this.images.upload(boardId, accountId, fetched.get().body()).id();
        }
        catch (ApiException ex) {
            log.info("A picture of a link preview could not be kept: {}", ex.getMessage());
            return null;
        }
    }

    @PreDestroy
    void close() throws IOException {
        this.fetcher.close();
    }
}
