package app.boardcraft.api;

import java.io.IOException;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.core.io.InputStreamResource;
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

import app.boardcraft.images.BoardImages;
import app.boardcraft.images.BoardImages.Delivery;
import app.boardcraft.images.BoardImages.Uploaded;
import app.boardcraft.security.AccountPrincipal;

/** Images for boards: uploaded by editors, delivered to members. */
@RestController
class ImageController {

    private final BoardImages images;

    ImageController(BoardImages images) {
        this.images = images;
    }

    /** The bytes of the file are the body, as they are; their format is found from them. */
    @PostMapping("/api/boards/{boardId}/images")
    @ResponseStatus(HttpStatus.CREATED)
    Uploaded upload(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID boardId,
            HttpServletRequest request) throws IOException {
        // One byte more than allowed is enough to know that it is too much.
        byte[] bytes = request.getInputStream().readNBytes(BoardImages.MAX_SIZE + 1);
        return this.images.upload(boardId, principal.id(), bytes);
    }

    record CopyRequest(List<UUID> images) {
    }

    record CopyResponse(Map<UUID, UUID> images) {
    }

    /** Copies images of other boards to this board, for elements pasted from there. */
    @PostMapping("/api/boards/{boardId}/images/copies")
    CopyResponse copy(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID boardId,
            @RequestBody CopyRequest body) {
        List<UUID> ids = body.images() == null ? List.of() : body.images();
        return new CopyResponse(this.images.copyImages(ids, boardId, principal.id()));
    }

    @GetMapping("/api/images/{imageId}")
    ResponseEntity<InputStreamResource> image(@AuthenticationPrincipal AccountPrincipal principal,
            @PathVariable UUID imageId) {
        Delivery image = this.images.open(imageId, principal.id());
        return ResponseEntity.ok()
            .contentType(MediaType.parseMediaType(image.contentType()))
            .contentLength(image.size())
            // An image never gets other bytes under its id.
            .cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePrivate().immutable())
            .header("X-Content-Type-Options", "nosniff")
            // Nothing in an image runs or loads; an SVG keeps its own styles and embedded pictures.
            .header("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox")
            .body(new InputStreamResource(image.content()));
    }
}
