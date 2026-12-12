package app.boardcraft.api;

import java.util.UUID;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import app.boardcraft.security.AccountPrincipal;
import app.boardcraft.videos.VideoPreviews;
import app.boardcraft.videos.VideoPreviews.Resolved;

/** Videos for boards: a link becomes what a video element is made of. */
@RestController
class VideoController {

    record LinkRequest(String url) {
    }

    private final VideoPreviews videos;

    VideoController(VideoPreviews videos) {
        this.videos = videos;
    }

    @PostMapping("/api/boards/{boardId}/videos")
    Resolved resolve(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID boardId,
            @RequestBody LinkRequest request) {
        return this.videos.resolve(boardId, principal.id(), request.url());
    }
}
