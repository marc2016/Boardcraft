package app.boardcraft.accounts;

import java.time.Instant;
import java.util.UUID;

/** A person's account as stored. */
public record Account(UUID id, String email, String displayName, String passwordHash, boolean admin,
        String oidcSubject, Instant emailConfirmedAt, Instant createdAt, Instant lastSignInAt, Instant disabledAt) {

    public boolean hasPassword() {
        return this.passwordHash != null;
    }

    public boolean oidcConnected() {
        return this.oidcSubject != null;
    }

    public boolean emailConfirmed() {
        return this.emailConfirmedAt != null;
    }

    /** Whether an administrator has disabled the account. */
    public boolean disabled() {
        return this.disabledAt != null;
    }
}
