package app.boardcraft.accounts;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class AccountSignInsTests {

    @Test
    void readsBrowserAndSystemWithoutVersions() {
        assertThat(AccountSignIns.device(
                "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15"))
            .isEqualTo("Safari on macOS");
        assertThat(AccountSignIns.device(
                "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1"))
            .isEqualTo("Safari on iOS");
        assertThat(AccountSignIns.device(
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0"))
            .isEqualTo("Edge on Windows");
        assertThat(AccountSignIns.device(
                "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"))
            .isEqualTo("Chrome on Android");
        assertThat(AccountSignIns.device("Java-http-client/25")).isEmpty();
        assertThat(AccountSignIns.device(null)).isEmpty();
    }

}
