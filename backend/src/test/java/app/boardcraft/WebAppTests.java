package app.boardcraft;

import java.net.http.HttpResponse;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;

class WebAppTests extends IntegrationTest {

    private static final String ENTRY_PAGE_MARKER = "Boardcraft test entry page";

    @ParameterizedTest
    @ValueSource(strings = { "/", "/b/some-board-id", "/b/some-board-id/settings", "/index.html" })
    void servesTheEntryPageForTheRootAndForClientRoutes(String path) {
        HttpResponse<String> response = get(path);
        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.body()).contains(ENTRY_PAGE_MARKER);
        assertThat(response.headers().firstValue("Content-Type")).hasValueSatisfying(
                (contentType) -> assertThat(contentType).startsWith("text/html"));
    }

    @ParameterizedTest
    @ValueSource(strings = { "/", "/b/some-board-id" })
    void entryPageMustBeRevalidated(String path) {
        assertThat(get(path).headers().firstValue("Cache-Control")).hasValue("no-cache");
    }

    @ParameterizedTest
    @ValueSource(strings = { "/api/does-not-exist", "/api", "/actuator/does-not-exist", "/ws", "/assets/missing.js",
            "/missing.png" })
    void unknownServerPathsAndMissingFilesAreNotMaskedByTheEntryPage(String path) {
        HttpResponse<String> response = get(path);
        assertThat(response.statusCode()).isEqualTo(404);
        assertThat(response.body()).doesNotContain(ENTRY_PAGE_MARKER);
    }

    @Test
    void hashedAssetsAreCachedForAYearAsImmutable() {
        HttpResponse<String> response = get("/assets/app-abc123.js");
        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.headers().firstValue("Cache-Control")).hasValueSatisfying((cacheControl) -> assertThat(
                cacheControl)
            .contains("max-age=31536000")
            .contains("public")
            .contains("immutable"));
    }
}
