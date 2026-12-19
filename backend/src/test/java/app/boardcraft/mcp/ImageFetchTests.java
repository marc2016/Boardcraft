package app.boardcraft.mcp;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import app.boardcraft.mcp.BoardTools.ToolError;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** The addresses the server does not fetch an image from, as a real server is set up. */
class ImageFetchTests {

    private final ImageFetch fetch = new ImageFetch(false, new AddressCheck());

    @ParameterizedTest
    @ValueSource(strings = { "https://127.0.0.1/logo.png", "https://localhost/logo.png", "https://10.0.0.8/logo.png",
            "https://192.168.1.1/logo.png", "https://169.254.169.254/latest/meta-data", "https://[::1]/logo.png",
            "https://[::ffff:127.0.0.1]/logo.png" })
    void addressesInsideTheNetworkAreNotReached(String address) {
        assertThatThrownBy(() -> this.fetch.fetch(address)).isInstanceOf(ToolError.class)
            .hasMessageContaining("not on the public internet");
    }

    @ParameterizedTest
    @ValueSource(strings = { "http://example.com/logo.png", "ftp://example.com/logo.png", "file:///etc/passwd",
            "https://example.com:8443/logo.png" })
    void onlyHttpsOnTheUsualPortIsFetched(String address) {
        assertThatThrownBy(() -> this.fetch.fetch(address)).isInstanceOf(ToolError.class);
    }

    @Test
    void addressesWithANameAndPasswordOrWithoutAHostAreRefused() {
        assertThatThrownBy(() -> this.fetch.fetch("https://user:secret@example.com/logo.png"))
            .isInstanceOf(ToolError.class);
        assertThatThrownBy(() -> this.fetch.fetch("not an address")).isInstanceOf(ToolError.class);
        assertThatThrownBy(() -> this.fetch.fetch(null)).isInstanceOf(ToolError.class);
    }

}
