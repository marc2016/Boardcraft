package app.boardcraft.security;

import java.nio.ByteBuffer;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.util.Arrays;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.web.webauthn.api.AuthenticatorTransport;
import org.springframework.security.web.webauthn.api.Bytes;
import org.springframework.security.web.webauthn.api.CredentialRecord;
import org.springframework.security.web.webauthn.api.ImmutableCredentialRecord;
import org.springframework.security.web.webauthn.api.ImmutablePublicKeyCose;
import org.springframework.security.web.webauthn.api.PublicKeyCredentialType;
import org.springframework.security.web.webauthn.management.UserCredentialRepository;
import org.springframework.stereotype.Repository;

/**
 * Passkeys in Boardcraft's own tables. A passkey belongs to an account by its
 * ID, which is also what the authenticator stores as the user handle, so a
 * changed email address or name does not affect it.
 */
@Repository
public class PasskeyRepository implements UserCredentialRepository {

    private final JdbcClient jdbc;

    PasskeyRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    /** Stores a new passkey, or the counters of one that was just used. */
    @Override
    public void save(CredentialRecord record) {
        String transports = record.getTransports()
            .stream()
            .map(AuthenticatorTransport::getValue)
            .sorted()
            .collect(Collectors.joining(","));
        this.jdbc.sql("""
                INSERT INTO passkeys (credential_id, account_id, label, public_key, signature_count, uv_initialized,
                                      backup_eligible, backup_state, transports, attestation_object,
                                      attestation_client_data_json, created_at, last_used_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT (credential_id) DO UPDATE
                SET signature_count = EXCLUDED.signature_count, uv_initialized = EXCLUDED.uv_initialized,
                    backup_eligible = EXCLUDED.backup_eligible, backup_state = EXCLUDED.backup_state,
                    last_used_at = EXCLUDED.last_used_at
                """)
            .params(record.getCredentialId().getBytes(), accountId(record.getUserEntityUserId()),
                    record.getLabel() != null ? record.getLabel() : "Passkey", record.getPublicKey().getBytes(),
                    record.getSignatureCount(), record.isUvInitialized(), record.isBackupEligible(),
                    record.isBackupState(), transports, bytes(record.getAttestationObject()),
                    bytes(record.getAttestationClientDataJSON()), Timestamp.from(record.getCreated()),
                    record.getLastUsed() != null ? Timestamp.from(record.getLastUsed()) : null)
            .update();
    }

    @Override
    public void delete(Bytes credentialId) {
        this.jdbc.sql("DELETE FROM passkeys WHERE credential_id = ?").param(credentialId.getBytes()).update();
    }

    /** Removes a passkey if it belongs to the account. Returns whether it did. */
    public boolean delete(UUID accountId, Bytes credentialId) {
        return this.jdbc.sql("DELETE FROM passkeys WHERE credential_id = ? AND account_id = ?")
            .params(credentialId.getBytes(), accountId)
            .update() > 0;
    }

    @Override
    public CredentialRecord findByCredentialId(Bytes credentialId) {
        return this.jdbc.sql("SELECT * FROM passkeys WHERE credential_id = ?")
            .param(credentialId.getBytes())
            .query(PasskeyRepository::map)
            .optional()
            .orElse(null);
    }

    @Override
    public List<CredentialRecord> findByUserId(Bytes userId) {
        return findByAccountId(accountId(userId));
    }

    public List<CredentialRecord> findByAccountId(UUID accountId) {
        return this.jdbc.sql("SELECT * FROM passkeys WHERE account_id = ? ORDER BY created_at")
            .param(accountId)
            .query(PasskeyRepository::map)
            .list();
    }

    public static Bytes userHandle(UUID accountId) {
        return new Bytes(ByteBuffer.allocate(16)
            .putLong(accountId.getMostSignificantBits())
            .putLong(accountId.getLeastSignificantBits())
            .array());
    }

    public static UUID accountId(Bytes userHandle) {
        byte[] bytes = userHandle.getBytes();
        if (bytes.length != 16) {
            // No account has such a handle.
            return new UUID(0, 0);
        }
        ByteBuffer buffer = ByteBuffer.wrap(bytes);
        return new UUID(buffer.getLong(), buffer.getLong());
    }

    private static byte[] bytes(Bytes value) {
        return value != null ? value.getBytes() : null;
    }

    private static CredentialRecord map(ResultSet rs, int row) throws SQLException {
        String transports = rs.getString("transports");
        Set<AuthenticatorTransport> transportSet = transports.isEmpty() ? Set.of()
                : Arrays.stream(transports.split(",")).map(AuthenticatorTransport::valueOf).collect(Collectors.toSet());
        byte[] attestationObject = rs.getBytes("attestation_object");
        byte[] clientData = rs.getBytes("attestation_client_data_json");
        Timestamp lastUsed = rs.getTimestamp("last_used_at");
        return ImmutableCredentialRecord.builder()
            .credentialType(PublicKeyCredentialType.PUBLIC_KEY)
            .credentialId(new Bytes(rs.getBytes("credential_id")))
            .userEntityUserId(userHandle(rs.getObject("account_id", UUID.class)))
            .label(rs.getString("label"))
            .publicKey(new ImmutablePublicKeyCose(rs.getBytes("public_key")))
            .signatureCount(rs.getLong("signature_count"))
            .uvInitialized(rs.getBoolean("uv_initialized"))
            .backupEligible(rs.getBoolean("backup_eligible"))
            .backupState(rs.getBoolean("backup_state"))
            .transports(transportSet)
            .attestationObject(attestationObject != null ? new Bytes(attestationObject) : null)
            .attestationClientDataJSON(clientData != null ? new Bytes(clientData) : null)
            .created(rs.getTimestamp("created_at").toInstant())
            .lastUsed(lastUsed != null ? lastUsed.toInstant() : null)
            .build();
    }
}
