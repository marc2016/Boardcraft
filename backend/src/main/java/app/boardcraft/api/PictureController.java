package app.boardcraft.api;

import java.time.Duration;
import java.util.UUID;

import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import app.boardcraft.accounts.AccountPictures;
import app.boardcraft.accounts.AccountPictures.Picture;
import app.boardcraft.web.ApiException;

/** Profile pictures, for everybody who is signed in: they appear wherever the person does. */
@RestController
class PictureController {

    private final AccountPictures pictures;

    PictureController(AccountPictures pictures) {
        this.pictures = pictures;
    }

    @GetMapping("/api/accounts/{id}/picture")
    ResponseEntity<byte[]> picture(@PathVariable UUID id) {
        Picture picture = this.pictures.of(id).orElseThrow(ApiException::notFound);
        return ResponseEntity.ok()
            .contentType(MediaType.parseMediaType(picture.contentType()))
            // The address changes with every new picture.
            .cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePrivate().immutable())
            .header("X-Content-Type-Options", "nosniff")
            .header("Content-Security-Policy", "default-src 'none'; sandbox")
            .body(picture.image());
    }
}
