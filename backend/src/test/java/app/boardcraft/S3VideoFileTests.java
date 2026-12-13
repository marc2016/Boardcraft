package app.boardcraft;

import org.junit.jupiter.api.Test;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import static org.assertj.core.api.Assertions.assertThat;

/** The tests of video files with an S3-compatible store: delivered by signed redirects. */
@Testcontainers
class S3VideoFileTests extends VideoFileTests {

    @Container
    static final GenericContainer<?> s3 = S3ImageTests.s3Mock();

    @DynamicPropertySource
    static void s3Store(DynamicPropertyRegistry registry) {
        registry.add("boardcraft.files-dir", () -> "");
        registry.add("boardcraft.s3.endpoint", () -> "http://" + s3.getHost() + ":" + s3.getMappedPort(9090));
        registry.add("boardcraft.s3.bucket", () -> "boardcraft");
        registry.add("boardcraft.s3.access-key", () -> "test");
        registry.add("boardcraft.s3.secret-key", () -> "test");
    }

    @Test
    void membersAreSentToASignedAddressOfTheStore() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Videos");
        String id = upload(ada, board);

        var answer = ada.getBytes("/api/video-files/" + id);

        assertThat(answer.statusCode()).isEqualTo(302);
        assertThat(answer.headers().firstValue("Location").orElseThrow()).contains("/boardcraft/boards/" + board
                + "/videos/" + id).contains("X-Amz-Signature=").contains("X-Amz-Expires=3600");
    }
}
