package app.boardcraft.api;

import java.io.IOException;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import app.boardcraft.images.BoardVideos;
import app.boardcraft.images.BoardVideos.Delivery;
import app.boardcraft.images.BoardVideos.LocalFile;
import app.boardcraft.images.BoardVideos.Redirect;
import app.boardcraft.images.BoardVideos.Uploaded;
import app.boardcraft.security.AccountPrincipal;

/**
 * Video files for boards (#120): uploaded by editors as a stream, delivered to
 * members so that players can seek, by a signed address of the S3 store or with
 * range requests from the server's folder.
 */
@RestController
class VideoFileController {

    private final BoardVideos videos;

    VideoFileController(BoardVideos videos) {
        this.videos = videos;
    }

    /** The bytes of the file are the body, as they are; their format is found from them. */
    @PostMapping("/api/boards/{boardId}/video-files")
    @ResponseStatus(HttpStatus.CREATED)
    Uploaded upload(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID boardId,
            HttpServletRequest request) throws IOException {
        return this.videos.upload(boardId, principal.id(), request.getInputStream());
    }

    record CopyRequest(List<UUID> videos) {
    }

    record CopyResponse(Map<UUID, UUID> videos) {
    }

    /** Copies video files of other boards to this board, for elements pasted from there. */
    @PostMapping("/api/boards/{boardId}/video-files/copies")
    CopyResponse copy(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID boardId,
            @RequestBody CopyRequest body) {
        List<UUID> ids = body.videos() == null ? List.of() : body.videos();
        return new CopyResponse(this.videos.copyVideos(ids, boardId, principal.id()));
    }

    /**
     * The video: a redirect to the store, or the file itself, whose ranges Spring
     * answers with 206 when the player asks for them.
     */
    @GetMapping("/api/video-files/{videoId}")
    ResponseEntity<Resource> video(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID videoId) {
        return answer(this.videos.deliver(videoId, principal.id()));
    }

    /** The answer for a video: a redirect to the store or the file, for members and guests. */
    static ResponseEntity<Resource> answer(Delivery delivery) {
        return switch (delivery) {
            case Redirect redirect -> ResponseEntity.status(HttpStatus.FOUND)
                .location(redirect.address())
                // A signed address expires: the next request must come here again.
                .cacheControl(CacheControl.noStore().cachePrivate())
                .build();
            case LocalFile file -> ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(file.contentType()))
                // A video never gets other bytes under its id.
                .cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePrivate().immutable())
                .header("X-Content-Type-Options", "nosniff")
                .header("Content-Security-Policy", "default-src 'none'; sandbox")
                .body(new FileSystemResource(file.path()));
        };
    }
}
