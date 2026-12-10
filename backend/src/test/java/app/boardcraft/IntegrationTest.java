package app.boardcraft;

import java.net.http.HttpResponse;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

/** Base class for tests that share one running application and one PostgreSQL instance. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(TestcontainersConfiguration.class)
abstract class IntegrationTest {

    @Value("${local.server.port}")
    private int port;

    HttpResponse<String> get(String path) {
        return Http.get(this.port, path);
    }
}
