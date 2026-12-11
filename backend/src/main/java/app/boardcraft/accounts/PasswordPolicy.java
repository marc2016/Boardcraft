package app.boardcraft.accounts;

import java.nio.charset.StandardCharsets;

import app.boardcraft.web.ApiException;

/** What Boardcraft accepts as a password. */
final class PasswordPolicy {

    static final int MIN_LENGTH = 10;

    /** The hash function works on at most 72 bytes; longer input is refused instead of cut off. */
    static final int MAX_BYTES = 72;

    private PasswordPolicy() {
    }

    static void check(String password) {
        if (password == null || password.length() < MIN_LENGTH) {
            throw ApiException.badRequest("password_too_short",
                    "The password must have at least " + MIN_LENGTH + " characters.");
        }
        if (password.getBytes(StandardCharsets.UTF_8).length > MAX_BYTES) {
            throw ApiException.badRequest("password_too_long",
                    "The password must not be longer than " + MAX_BYTES + " characters.");
        }
    }
}
