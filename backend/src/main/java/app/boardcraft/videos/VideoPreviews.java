package app.boardcraft.videos;

import java.io.IOException;
import java.io.InputStream;
import java.net.ProxySelector;
import java.net.URI;
import java.net.URISyntaxException;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Arrays;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import app.boardcraft.accounts.InstanceSettings;
import app.boardcraft.boards.BoardAccess;
import app.boardcraft.boards.Role;
import app.boardcraft.images.BoardImages;
import app.boardcraft.web.ApiException;

/**
 * Turns a link into what a video element needs: the video's checked parts, and,
 * asked once from the provider, its title and preview picture. The picture is
 * kept as an image of the board, so that browsers never ask the provider for
 * it. Requests go only to the providers' fixed addresses, built from the
 * checked id, and pictures are fetched only from the providers' picture hosts.
 */
@Service
public class VideoPreviews {

    /** The largest preview picture that is fetched, in bytes. */
    static final int MAX_PICTURE = 2 * 1024 * 1024;

    private static final Duration TIMEOUT = Duration.ofSeconds(5);

    private static final int MAX_TITLE = 200;

    private static final Logger log = LoggerFactory.getLogger(VideoPreviews.class);

    private static final JsonMapper JSON = JsonMapper.builder().build();

    /** What a video element is made from. {@code image} is null where no picture could be kept. */
    public record Resolved(String provider, String video, String hash, long start, String title, UUID image,
            Integer width, Integer height) {
    }

    private final BoardAccess access;

    private final BoardImages images;

    private final InstanceSettings settings;

    private final String youtubeOembed;

    private final String vimeoOembed;

    private final Set<String> pictureHosts;

    private final HttpClient http = HttpClient.newBuilder()
        .connectTimeout(TIMEOUT)
        .followRedirects(HttpClient.Redirect.NEVER)
        .proxy(ProxySelector.getDefault())
        .build();

    VideoPreviews(BoardAccess access, BoardImages images, InstanceSettings settings,
            @Value("${boardcraft.videos.youtube-oembed:https://www.youtube.com/oembed}") String youtubeOembed,
            @Value("${boardcraft.videos.vimeo-oembed:https://vimeo.com/api/oembed.json}") String vimeoOembed,
            @Value("${boardcraft.videos.picture-hosts:i.ytimg.com,i.vimeocdn.com}") String pictureHosts) {
        this.access = access;
        this.images = images;
        this.settings = settings;
        this.youtubeOembed = youtubeOembed;
        this.vimeoOembed = vimeoOembed;
        this.pictureHosts = Arrays.stream(pictureHosts.split(","))
            .map(String::strip)
            .filter((host) -> !host.isEmpty())
            .map((host) -> host.toLowerCase(Locale.ROOT))
            .collect(Collectors.toUnmodifiableSet());
    }

    /**
     * @throws ApiException {@code videos_off} while videos are switched off, {@code not_a_video} for a link to
     *         no single video of YouTube or Vimeo, {@code video_unavailable} if the provider does not show it
     */
    public Resolved resolve(UUID boardId, UUID accountId, String url) {
        this.access.require(boardId, accountId, Role.EDITOR);
        if (!this.settings.videosEnabled()) {
            throw ApiException.conflict("videos_off", "Videos are switched off on this instance.");
        }
        VideoLinks.Link link = VideoLinks.parse(url)
            .orElseThrow(() -> ApiException.badRequest("not_a_video",
                    "Only videos of YouTube and Vimeo can be shown."));
        JsonNode oembed = oembed(link);
        String title = "";
        UUID image = null;
        Integer width = null;
        Integer height = null;
        if (oembed != null) {
            title = oembed.path("title").asString("").strip();
            if (title.length() > MAX_TITLE) {
                title = title.substring(0, MAX_TITLE - 1) + "…";
            }
            byte[] picture = picture(oembed.path("thumbnail_url").asString(""));
            if (picture != null && this.images.available()) {
                try {
                    BoardImages.Uploaded kept = this.images.upload(boardId, accountId, picture);
                    image = kept.id();
                    width = kept.width();
                    height = kept.height();
                }
                catch (ApiException ex) {
                    log.info("The preview picture of a video could not be kept: {}", ex.getMessage());
                }
            }
        }
        return new Resolved(link.provider(), link.video(), link.hash(), link.start(), title, image, width, height);
    }

    /** What the provider says about the video, or null if it could not be asked. */
    private JsonNode oembed(VideoLinks.Link link) {
        String base = VideoLinks.YOUTUBE.equals(link.provider()) ? this.youtubeOembed : this.vimeoOembed;
        URI uri = URI.create(base + "?format=json&url="
                + URLEncoder.encode(VideoLinks.page(link), StandardCharsets.UTF_8));
        HttpResponse<byte[]> response;
        try {
            response = this.http.send(HttpRequest.newBuilder(uri).timeout(TIMEOUT).GET().build(),
                    HttpResponse.BodyHandlers.ofByteArray());
        }
        catch (IOException ex) {
            log.info("{} could not be asked about a video: {}", link.provider(), ex.getMessage());
            return null;
        }
        catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            return null;
        }
        int status = response.statusCode();
        if (status == 401 || status == 403 || status == 404) {
            throw new ApiException(HttpStatus.UNPROCESSABLE_CONTENT, "video_unavailable",
                    "The video is not available to the public.");
        }
        if (status != 200) {
            log.info("{} answered {} about a video", link.provider(), status);
            return null;
        }
        try {
            JsonNode node = JSON.readTree(response.body());
            return node.isObject() ? node : null;
        }
        catch (JacksonException ex) {
            return null;
        }
    }

    /** The picture at this address if it is on a picture host of the providers and small enough, or null. */
    private byte[] picture(String address) {
        URI uri;
        try {
            uri = new URI(address);
        }
        catch (URISyntaxException ex) {
            return null;
        }
        String scheme = uri.getScheme();
        String host = uri.getHost();
        if (host == null || scheme == null || !(scheme.equals("https") || scheme.equals("http"))
                || !this.pictureHosts.contains(host.toLowerCase(Locale.ROOT)) || uri.getRawUserInfo() != null) {
            return null;
        }
        try {
            HttpResponse<InputStream> response = this.http.send(
                    HttpRequest.newBuilder(uri).timeout(TIMEOUT).GET().build(),
                    HttpResponse.BodyHandlers.ofInputStream());
            try (InputStream body = response.body()) {
                if (response.statusCode() != 200) {
                    return null;
                }
                byte[] bytes = body.readNBytes(MAX_PICTURE + 1);
                return bytes.length > MAX_PICTURE ? null : bytes;
            }
        }
        catch (IOException ex) {
            log.info("The preview picture of a video could not be fetched: {}", ex.getMessage());
            return null;
        }
        catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            return null;
        }
    }
}
