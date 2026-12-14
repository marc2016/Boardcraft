package app.boardcraft.accounts;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class AccountRepository {

    private static final String COLUMNS = "id, email, display_name, password_hash, admin, oidc_subject, "
            + "email_confirmed_at, created_at, last_sign_in_at, disabled_at, picture_updated_at, language";

    private final JdbcClient jdbc;

    AccountRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<Account> findById(UUID id) {
        return this.jdbc.sql("SELECT " + COLUMNS + " FROM accounts WHERE id = ?")
            .param(id)
            .query(AccountRepository::map)
            .optional();
    }

    public Optional<Account> findByEmail(String email) {
        return this.jdbc.sql("SELECT " + COLUMNS + " FROM accounts WHERE lower(email) = lower(?)")
            .param(email)
            .query(AccountRepository::map)
            .optional();
    }

    public Optional<Account> findByOidcSubject(String subject) {
        return this.jdbc.sql("SELECT " + COLUMNS + " FROM accounts WHERE oidc_subject = ?")
            .param(subject)
            .query(AccountRepository::map)
            .optional();
    }

    /** How many accounts there are. */
    public int count() {
        return this.jdbc.sql("SELECT count(*) FROM accounts").query(Integer.class).single();
    }

    public List<Account> findAll() {
        return this.jdbc.sql("SELECT " + COLUMNS + " FROM accounts ORDER BY created_at, email")
            .query(AccountRepository::map)
            .list();
    }

    /**
     * Stores a new account. The first account of an instance becomes administrator;
     * a lock for the duration of the transaction keeps two simultaneous first
     * registrations from both winning.
     */
    Account insert(UUID id, String email, String displayName, String passwordHash, String oidcSubject,
            Instant emailConfirmedAt, Instant now, String language) {
        this.jdbc.sql("SELECT pg_advisory_xact_lock(4207001)").query((rs, row) -> 0).list();
        boolean first = this.jdbc.sql("SELECT NOT EXISTS (SELECT 1 FROM accounts)").query(Boolean.class).single();
        this.jdbc.sql("""
                INSERT INTO accounts (id, email, display_name, password_hash, admin, oidc_subject,
                                      email_confirmed_at, created_at, language)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """)
            .params(id, email, displayName, passwordHash, first, oidcSubject, timestamp(emailConfirmedAt),
                    timestamp(now), language)
            .update();
        return new Account(id, email, displayName, passwordHash, first, oidcSubject, emailConfirmedAt, now, null,
                null, null, language);
    }

    boolean anyAccountExists() {
        return this.jdbc.sql("SELECT EXISTS (SELECT 1 FROM accounts)").query(Boolean.class).single();
    }

    void updateLanguage(UUID id, String language) {
        this.jdbc.sql("UPDATE accounts SET language = ? WHERE id = ?").params(language, id).update();
    }

    void updateDisplayName(UUID id, String displayName) {
        this.jdbc.sql("UPDATE accounts SET display_name = ? WHERE id = ?").params(displayName, id).update();
    }

    void updateEmail(UUID id, String email, Instant confirmedAt) {
        this.jdbc.sql("UPDATE accounts SET email = ?, email_confirmed_at = ? WHERE id = ?")
            .params(email, timestamp(confirmedAt), id)
            .update();
    }

    void updatePasswordHash(UUID id, String passwordHash) {
        this.jdbc.sql("UPDATE accounts SET password_hash = ? WHERE id = ?").params(passwordHash, id).update();
    }

    void confirmEmail(UUID id, Instant now) {
        this.jdbc.sql("UPDATE accounts SET email_confirmed_at = ? WHERE id = ? AND email_confirmed_at IS NULL")
            .params(timestamp(now), id)
            .update();
    }

    void updateOidcSubject(UUID id, String subject) {
        this.jdbc.sql("UPDATE accounts SET oidc_subject = ? WHERE id = ?").params(subject, id).update();
    }

    void recordSignIn(UUID id, Instant now) {
        this.jdbc.sql("UPDATE accounts SET last_sign_in_at = ? WHERE id = ?").params(timestamp(now), id).update();
    }

    void updateDisabledAt(UUID id, Instant disabledAt) {
        this.jdbc.sql("UPDATE accounts SET disabled_at = ? WHERE id = ?").params(timestamp(disabledAt), id).update();
    }

    void updateAdmin(UUID id, boolean admin) {
        this.jdbc.sql("UPDATE accounts SET admin = ? WHERE id = ?").params(admin, id).update();
    }

    /** How many administrators other than {@code excluding} can sign in. */
    int countActiveAdminsOtherThan(UUID excluding) {
        return this.jdbc.sql("SELECT count(*) FROM accounts WHERE admin AND disabled_at IS NULL AND id <> ?")
            .param(excluding)
            .query(Integer.class)
            .single();
    }

    void delete(UUID id) {
        this.jdbc.sql("DELETE FROM accounts WHERE id = ?").param(id).update();
    }

    static Timestamp timestamp(Instant instant) {
        return instant != null ? Timestamp.from(instant) : null;
    }

    static Instant instant(ResultSet rs, String column) throws SQLException {
        Timestamp value = rs.getTimestamp(column);
        return value != null ? value.toInstant() : null;
    }

    private static Account map(ResultSet rs, int row) throws SQLException {
        return new Account(rs.getObject("id", UUID.class), rs.getString("email"), rs.getString("display_name"),
                rs.getString("password_hash"), rs.getBoolean("admin"), rs.getString("oidc_subject"),
                instant(rs, "email_confirmed_at"), instant(rs, "created_at"), instant(rs, "last_sign_in_at"),
                instant(rs, "disabled_at"), instant(rs, "picture_updated_at"), rs.getString("language"));
    }
}
