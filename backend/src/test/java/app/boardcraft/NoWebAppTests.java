package app.boardcraft;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The server provides the API only. The web app is delivered by the frontend
 * container, which forwards API requests to the server.
 */
class NoWebAppTests extends IntegrationTest {

    @ParameterizedTest
    @ValueSource(strings = { "/", "/settings", "/b/some-board-id", "/index.html", "/assets/app.js" })
    void doesNotDeliverTheWebApp(String path) {
        assertThat(get(path).statusCode()).isEqualTo(404);
    }

    @ParameterizedTest
    @ValueSource(strings = { "/api/does-not-exist", "/api" })
    void unknownApiPathsDoNotDeliverTheWebAppEither(String path) {
        // Without a session every API path that is not public answers 401; see SecurityTests.
        assertThat(get(path).statusCode()).isEqualTo(401);
        assertThat(get(path).body()).doesNotContain("<html");
    }
}
