package app.boardcraft.security;

import java.util.Optional;
import java.util.UUID;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpRequestResponseHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.session.FindByIndexNameSessionRepository;
import org.springframework.stereotype.Component;

import app.boardcraft.accounts.Account;
import app.boardcraft.accounts.AccountRepository;

/**
 * Keeps the signed-in state in the session as the account's ID only, and builds
 * the security context from the database on each request.
 *
 * <p>
 * Sessions live in the database across updates of Boardcraft. Storing plain text
 * instead of serialized security classes keeps them readable by every later
 * version, and reading the account on each request means that an account that no
 * longer exists, is disabled or is no longer an administrator, is treated as such
 * at once.
 */
@Component
public class AccountSecurityContextRepository implements SecurityContextRepository {

    private static final String ACCOUNT_ID = "boardcraft.accountId";

    private final AccountRepository accounts;

    AccountSecurityContextRepository(AccountRepository accounts) {
        this.accounts = accounts;
    }

    @Override
    public SecurityContext loadContext(HttpRequestResponseHolder holder) {
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        signedInAccount(holder.getRequest())
            .ifPresent((account) -> context.setAuthentication(new AccountAuthentication(principal(account))));
        return context;
    }

    @Override
    public void saveContext(SecurityContext context, HttpServletRequest request, HttpServletResponse response) {
        Authentication authentication = context.getAuthentication();
        if (authentication instanceof AccountAuthentication account) {
            HttpSession session = request.getSession(true);
            session.setAttribute(ACCOUNT_ID, account.getName());
            // Lets all sessions of an account be found, to end them.
            session.setAttribute(FindByIndexNameSessionRepository.PRINCIPAL_NAME_INDEX_NAME, account.getName());
            return;
        }
        if (authentication != null) {
            // Another kind of authentication, such as the OIDC provider's answer on its way
            // through the filter chain, never becomes the signed-in state and never ends one.
            return;
        }
        HttpSession session = request.getSession(false);
        if (session != null) {
            session.removeAttribute(ACCOUNT_ID);
            session.removeAttribute(FindByIndexNameSessionRepository.PRINCIPAL_NAME_INDEX_NAME);
        }
    }

    @Override
    public boolean containsContext(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        return session != null && session.getAttribute(ACCOUNT_ID) != null;
    }

    /** The account the request's session is signed in as, if any. */
    public Optional<UUID> signedInAccountId(HttpServletRequest request) {
        return signedInAccount(request).map(Account::id);
    }

    private Optional<Account> signedInAccount(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session == null || !(session.getAttribute(ACCOUNT_ID) instanceof String id)) {
            return Optional.empty();
        }
        try {
            return this.accounts.findById(UUID.fromString(id)).filter((account) -> !account.disabled());
        }
        catch (IllegalArgumentException ex) {
            return Optional.empty();
        }
    }

    static AccountPrincipal principal(Account account) {
        return new AccountPrincipal(account.id(), account.admin());
    }
}
