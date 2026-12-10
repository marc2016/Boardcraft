package app.boardcraft;

import java.net.http.HttpResponse;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class InfoTests extends IntegrationTest {

    @Test
    void reportsNameVersionAndCommitOfADevelopmentBuild() {
        HttpResponse<String> response = get("/api/info");
        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(JsonPath.<String>read(response.body(), "$.name")).isEqualTo("Boardcraft");
        assertThat(JsonPath.<String>read(response.body(), "$.version")).isEqualTo("0.0.0-dev");
        assertThat(JsonPath.<String>read(response.body(), "$.commit")).isEqualTo("unknown");
    }

    @Test
    void unknownApiPathIsNotFound() {
        assertThat(get("/api/does-not-exist").statusCode()).isEqualTo(404);
    }
}
