package app.boardcraft.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.stereotype.Service;

import app.boardcraft.accounts.Account;
import app.boardcraft.accounts.AccountService;
import app.boardcraft.accounts.AccountSignIns;
import app.boardcraft.accounts.AccountSignIns.Method;
import app.boardcraft.web.ApiException;

/**
 * Makes a request's session a signed-in one. Every way to sign in ends here, after
 * it has established who the person is.
 */
@Service
public class SignInService {

    private final AccountSecurityContextRepository contexts;

    private final CsrfTokenRepository csrfTokens;

    private final AccountService accounts;

    private final AccountSignIns signIns;

    SignInService(AccountSecurityContextRepository contexts, CsrfTokenRepository csrfTokens, AccountService accounts,
            AccountSignIns signIns) {
        this.signIns = signIns;
        this.contexts = contexts;
        this.csrfTokens = csrfTokens;
        this.accounts = accounts;
    }

    /**
     * @param method how the person showed who they are, kept among the account's recent sign-ins
     * @throws ApiException for a disabled account, whichever way the person came
     */
    public void signIn(Account account, Method method, HttpServletRequest request, HttpServletResponse response) {
        if (account.disabled()) {
            throw ApiException.forbidden("account_disabled",
                    "This account is disabled. Ask an administrator of this instance.");
        }
        // A new session ID, so that an ID known before the sign-in is worthless.
        if (request.getSession(false) != null) {
            request.changeSessionId();
        }
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(new AccountAuthentication(AccountSecurityContextRepository.principal(account)));
        SecurityContextHolder.setContext(context);
        this.contexts.saveContext(context, request, response);
        // The CSRF token from before the sign-in is dropped; the web app fetches a new one.
        this.csrfTokens.saveToken(null, request, response);
        this.accounts.recordSignIn(account.id());
        this.signIns.record(account.id(), method, request.getHeader("User-Agent"));
    }
}
