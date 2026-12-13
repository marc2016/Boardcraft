package app.boardcraft.api;

import app.boardcraft.accounts.Account;

/** What the web app learns about the signed-in account. */
public record AccountView(String id, String email, String name, boolean admin, boolean hasPassword,
        boolean oidcConnected, String picture, String language) {

    static AccountView of(Account account) {
        return new AccountView(account.id().toString(), account.email(), account.displayName(), account.admin(),
                account.hasPassword(), account.oidcConnected(), account.picture(), account.language());
    }
}
