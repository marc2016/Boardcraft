package app.boardcraft;

import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.containers.wait.strategy.Wait;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

/** The tests of images with the files in an S3-compatible store instead of a folder. */
@Testcontainers
class S3ImageTests extends ImageTests {

    static final String S3MOCK_IMAGE = "adobe/s3mock:4.11.0";

    @Container
    static final GenericContainer<?> s3 = s3Mock();

    @DynamicPropertySource
    static void s3Store(DynamicPropertyRegistry registry) {
        registry.add("boardcraft.files-dir", () -> "");
        registry.add("boardcraft.s3.endpoint", () -> "http://" + s3.getHost() + ":" + s3.getMappedPort(9090));
        registry.add("boardcraft.s3.bucket", () -> "boardcraft");
        registry.add("boardcraft.s3.access-key", () -> "test");
        registry.add("boardcraft.s3.secret-key", () -> "test");
    }

    @SuppressWarnings("resource")
    static GenericContainer<?> s3Mock() {
        return new GenericContainer<>(S3MOCK_IMAGE).withExposedPorts(9090)
            .withEnv("COM_ADOBE_TESTING_S3MOCK_STORE_INITIAL_BUCKETS", "boardcraft")
            .withEnv("initialBuckets", "boardcraft")
            .waitingFor(Wait.forHttp("/").forPort(9090).forStatusCodeMatching((status) -> status < 500));
    }
}
