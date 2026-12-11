package app.boardcraft.security;

import java.util.List;

import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

/**
 * The one kind of signed-in state, whichever way the person signed in: with a
 * password, a passkey or through the OIDC provider.
 */
public final class AccountAuthentication extends AbstractAuthenticationToken {

    private final AccountPrincipal principal;

    public AccountAuthentication(AccountPrincipal principal) {
        super(principal.admin()
                ? List.of(new SimpleGrantedAuthority("ROLE_USER"), new SimpleGrantedAuthority("ROLE_ADMIN"))
                : List.of(new SimpleGrantedAuthority("ROLE_USER")));
        this.principal = principal;
        setAuthenticated(true);
    }

    @Override
    public AccountPrincipal getPrincipal() {
        return this.principal;
    }

    @Override
    public Object getCredentials() {
        return null;
    }

    /** The account's ID. Spring Session records it with the session. */
    @Override
    public String getName() {
        return this.principal.id().toString();
    }
}
