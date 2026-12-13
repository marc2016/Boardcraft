package app.boardcraft.mcp;

import java.util.List;

/**
 * A client of the authorization server.
 * @param checked whether its name is tied to a domain: true for a client whose
 * id is the address of its metadata document, false for one that registered
 * itself and may call itself anything
 */
record OAuthClient(String clientId, String name, List<String> redirectUris, boolean checked) {

    boolean allows(String redirectUri) {
        return this.redirectUris.stream().anyMatch((registered) -> RedirectUris.matches(registered, redirectUri));
    }
}
