package app.boardcraft.api;

import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import app.boardcraft.api.BoardViews.FolderView;
import app.boardcraft.boards.Folders;
import app.boardcraft.security.AccountPrincipal;

/** A person's own folders. They are listed together with the boards. */
@RestController
@RequestMapping("/api/folders")
class FolderController {

    record NameRequest(String name) {
    }

    record CreateRequest(String name, String parentId) {
    }

    record ParentRequest(String parentId) {
    }

    private final Folders folders;

    FolderController(Folders folders) {
        this.folders = folders;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    FolderView create(@AuthenticationPrincipal AccountPrincipal principal, @RequestBody CreateRequest body) {
        return FolderView.of(this.folders.create(principal.id(), body.name(), body.parentId()));
    }

    /** Moves the folder to the top level (parentId null) or into another folder. */
    @PutMapping("/{id}/parent")
    FolderView move(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id,
            @RequestBody ParentRequest body) {
        return FolderView.of(this.folders.move(id, principal.id(), body.parentId()));
    }

    @PatchMapping("/{id}")
    FolderView rename(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id,
            @RequestBody NameRequest body) {
        return FolderView.of(this.folders.rename(id, principal.id(), body.name()));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id) {
        this.folders.delete(id, principal.id());
    }
}
