package app.boardcraft.mcp;

import java.net.InetAddress;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

import static org.assertj.core.api.Assertions.assertThat;

/** The rules for redirect addresses, metadata documents and the addresses they may be fetched from. */
class OAuthRulesTests {

    private static final JsonMapper JSON = JsonMapper.builder().build();

    @Test
    void redirectAddresses() {
        assertThat(RedirectUris.acceptable("https://claude.ai/api/mcp/auth_callback")).isTrue();
        assertThat(RedirectUris.acceptable("http://localhost:3000/callback")).isTrue();
        assertThat(RedirectUris.acceptable("http://127.0.0.1/callback")).isTrue();
        assertThat(RedirectUris.acceptable("http://[::1]/callback")).isTrue();
        assertThat(RedirectUris.acceptable("http://example.com/callback")).isFalse();
        assertThat(RedirectUris.acceptable("cursor://callback")).isFalse();
        assertThat(RedirectUris.acceptable("https://claude.ai/cb#x")).isFalse();
        assertThat(RedirectUris.acceptable("https://user@claude.ai/cb")).isFalse();
        assertThat(RedirectUris.acceptable("javascript:alert(1)")).isFalse();
    }

    @Test
    void onlyLoopbackPortsMayDiffer() {
        assertThat(RedirectUris.matches("http://127.0.0.1/callback", "http://127.0.0.1:51234/callback")).isTrue();
        assertThat(RedirectUris.matches("http://localhost/callback", "http://localhost:8/callback")).isTrue();
        assertThat(RedirectUris.matches("http://localhost/callback", "http://localhost:8/other")).isFalse();
        assertThat(RedirectUris.matches("http://localhost/callback", "http://127.0.0.1/callback")).isFalse();
        assertThat(RedirectUris.matches("https://claude.ai/cb", "https://claude.ai:444/cb")).isFalse();
        assertThat(RedirectUris.matches("https://claude.ai/cb", "https://claude.ai/cb?x=1")).isFalse();
    }

    @Test
    void addressesAMetadataDocumentMayComeFrom() throws Exception {
        AddressCheck check = new AddressCheck();
        for (String internal : new String[] { "127.0.0.1", "10.0.0.5", "172.16.3.4", "192.168.1.1", "169.254.169.254",
                "100.64.0.1", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:10.0.0.1", "224.0.0.1" }) {
            assertThat(check.isPublic(InetAddress.getByName(internal))).as(internal).isFalse();
        }
        for (String external : new String[] { "1.1.1.1", "160.79.104.10", "2606:4700:4700::1111" }) {
            assertThat(check.isPublic(InetAddress.getByName(external))).as(external).isTrue();
        }
    }

    @Test
    void metadataDocuments() {
        String id = "https://app.example/oauth/client.json";
        assertThat(OAuthClients.isDocumentAddress(id)).isTrue();
        assertThat(OAuthClients.isDocumentAddress("https://app.example")).isFalse();
        assertThat(OAuthClients.isDocumentAddress("http://app.example/client.json")).isFalse();
        assertThat(OAuthClients.parseDocument(id, JSON.readTree("""
                {"client_id": "https://app.example/oauth/client.json", "client_name": "App",
                 "redirect_uris": ["https://app.example/cb"]}""")))
            .hasValueSatisfying((client) -> {
                assertThat(client.name()).isEqualTo("App");
                assertThat(client.checked()).isTrue();
            });
        assertThat(OAuthClients.parseDocument(id, JSON.readTree("""
                {"client_id": "https://other.example/client.json", "redirect_uris": ["https://app.example/cb"]}""")))
            .isEmpty();
        assertThat(OAuthClients.parseDocument(id, JSON.readTree("""
                {"client_id": "https://app.example/oauth/client.json", "redirect_uris": ["app://cb"]}""")))
            .isEmpty();
        assertThat(OAuthClients.parseDocument(id, JSON.readTree("""
                {"client_id": "https://app.example/oauth/client.json", "redirect_uris": ["https://app.example/cb"],
                 "token_endpoint_auth_method": "private_key_jwt"}"""))).isEmpty();
    }

    @Test
    void scopes() {
        assertThat(Scopes.requested(null)).isEqualTo("boards:read boards:write");
        assertThat(Scopes.requested("boards:write")).isEqualTo("boards:read boards:write");
        assertThat(Scopes.requested("boards:read offline_access")).isEqualTo("boards:read offline_access");
        assertThat(Scopes.requested("admin")).isNull();
    }
}
