package app.boardcraft.accounts;

import java.time.Instant;
import java.util.UUID;

/** A person's account as stored. */
public record Account(UUID id, String email, String displayName, String passwordHash, boolean admin,
        String oidcSubject, Instant emailConfirmedAt, Instant createdAt, Instant lastSignInAt, Instant disabledAt,
        Instant pictureUpdatedAt, String language) {

    public boolean hasPassword() {
        return this.passwordHash != null;
    }

    public boolean oidcConnected() {
        return this.oidcSubject != null;
    }

    public boolean emailConfirmed() {
        return this.emailConfirmedAt != null;
    }

    /** The address of the profile picture, or null without one. It changes with every new picture. */
    public String picture() {
        return pictureOf(this.id, this.pictureUpdatedAt);
    }

    /** The address of a person's profile picture, or null without one. */
    public static String pictureOf(UUID id, Instant updatedAt) {
        return updatedAt == null ? null : "/api/accounts/" + id + "/picture?v=" + updatedAt.toEpochMilli();
    }

    /** Whether an administrator has disabled the account. */
    public boolean disabled() {
        return this.disabledAt != null;
    }
}
