package app.boardcraft.api;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import app.boardcraft.api.BoardViews.BoardView;
import app.boardcraft.api.BoardViews.PersonView;
import app.boardcraft.boards.Templates;
import app.boardcraft.boards.Templates.Template;
import app.boardcraft.security.AccountPrincipal;
import app.boardcraft.web.ApiException;

/** Templates that every signed-in user can see, use and rate. */
@RestController
@RequestMapping("/api/templates")
class TemplateController {

    record PublishRequest(String boardId, String name, String description) {
    }

    record ChangeRequest(String name, String description) {
    }

    record UseRequest(String name) {
    }

    record RatingRequest(Double stars) {
    }

    /**
     * {@code mine} says whether the caller is the author; {@code sourceBoardId} is only
     * given to the author. {@code average} is null while nobody has rated it.
     */
    record TemplateView(String id, String name, String description, PersonView author, boolean mine,
            String sourceBoardId, Instant publishedAt, Instant updatedAt, Long previewVersion, Double average,
            int ratingCount, Integer myStars) {

        static TemplateView of(Template template, UUID accountId) {
            boolean mine = template.isBy(accountId);
            return new TemplateView(template.id().toString(), template.name(), template.description(),
                    PersonView.of(template.author()), mine,
                    mine && template.sourceBoardId() != null ? template.sourceBoardId().toString() : null,
                    template.publishedAt(), template.updatedAt(),
                    template.previewUpdatedAt() != null ? template.previewUpdatedAt().toEpochMilli() : null,
                    template.average(), template.ratingCount(), template.myStars());
        }
    }

    private final Templates templates;

    TemplateController(Templates templates) {
        this.templates = templates;
    }

    @GetMapping
    List<TemplateView> all(@AuthenticationPrincipal AccountPrincipal principal) {
        return this.templates.all(principal.id())
            .stream()
            .map((template) -> TemplateView.of(template, principal.id()))
            .toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    TemplateView publish(@AuthenticationPrincipal AccountPrincipal principal, @RequestBody PublishRequest body) {
        return TemplateView.of(
                this.templates.publish(principal.id(), body.boardId(), body.name(), body.description()),
                principal.id());
    }

    @PatchMapping("/{id}")
    TemplateView change(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id,
            @RequestBody ChangeRequest body) {
        return TemplateView.of(this.templates.change(id, principal.id(), body.name(), body.description()),
                principal.id());
    }

    @PutMapping("/{id}/snapshot")
    TemplateView update(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id) {
        return TemplateView.of(this.templates.update(id, principal.id()), principal.id());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void remove(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id) {
        this.templates.remove(id, principal.id(), principal.admin());
    }

    @PostMapping("/{id}/boards")
    @ResponseStatus(HttpStatus.CREATED)
    BoardView use(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id,
            @RequestBody(required = false) UseRequest body) {
        return BoardView.of(this.templates.use(id, principal.id(), body != null ? body.name() : null));
    }

    @PutMapping("/{id}/rating")
    TemplateView rate(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id,
            @RequestBody RatingRequest body) {
        return TemplateView.of(this.templates.rate(id, principal.id(), body.stars()), principal.id());
    }

    @DeleteMapping("/{id}/rating")
    TemplateView unrate(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id) {
        return TemplateView.of(this.templates.unrate(id, principal.id()), principal.id());
    }

    @GetMapping("/{id}/preview")
    ResponseEntity<byte[]> preview(@PathVariable UUID id) {
        byte[] image = this.templates.preview(id).orElseThrow(ApiException::notFound);
        return ResponseEntity.ok()
            .contentType(MediaType.IMAGE_PNG)
            .cacheControl(CacheControl.maxAge(Duration.ofDays(7)).cachePrivate())
            .body(image);
    }
}
