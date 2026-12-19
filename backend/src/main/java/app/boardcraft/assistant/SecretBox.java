package app.boardcraft.assistant;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.util.Base64;

import javax.crypto.Cipher;
import javax.crypto.Mac;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Encrypts what the database must not hold in the clear: the API keys of AI
 * providers. The key is {@code BOARDCRAFT_ENCRYPTION_KEY}, 32 random bytes in
 * Base64. Without it nothing can be stored, and the settings say so.
 */
@Component
public class SecretBox {

    private static final SecureRandom RANDOM = new SecureRandom();

    private static final int NONCE = 12;

    private final SecretKeySpec key;

    private final SecretKeySpec signing;

    SecretBox(@Value("${boardcraft.encryption-key:}") String encoded) {
        if (encoded == null || encoded.isBlank()) {
            this.key = null;
            this.signing = null;
            return;
        }
        byte[] bytes;
        try {
            bytes = Base64.getDecoder().decode(encoded.strip());
        }
        catch (IllegalArgumentException ex) {
            bytes = new byte[0];
        }
        if (bytes.length != 32) {
            throw new IllegalStateException(
                    "BOARDCRAFT_ENCRYPTION_KEY has to be 32 random bytes in Base64, as `openssl rand -base64 32` makes them.");
        }
        this.key = new SecretKeySpec(bytes, "AES");
        this.signing = new SecretKeySpec(mac(new SecretKeySpec(bytes, "HmacSHA256"),
                "boardcraft assistant signatures".getBytes(StandardCharsets.UTF_8)), "HmacSHA256");
    }

    /** Whether a key is set, so that secrets can be stored. */
    public boolean available() {
        return this.key != null;
    }

    /**
     * @param scope what the secret belongs to; it only decrypts with the same scope, so a row copied elsewhere is
     * worthless
     */
    public byte[] encrypt(String scope, String secret) {
        byte[] nonce = new byte[NONCE];
        RANDOM.nextBytes(nonce);
        byte[] sealed = cipher(Cipher.ENCRYPT_MODE, nonce, scope, secret.getBytes(StandardCharsets.UTF_8));
        return ByteBuffer.allocate(NONCE + sealed.length).put(nonce).put(sealed).array();
    }

    /** @throws IllegalStateException when it was encrypted under another key or for another scope */
    public String decrypt(String scope, byte[] stored) {
        if (stored.length <= NONCE) {
            throw new IllegalStateException("Not a stored secret.");
        }
        byte[] nonce = new byte[NONCE];
        System.arraycopy(stored, 0, nonce, 0, NONCE);
        byte[] sealed = new byte[stored.length - NONCE];
        System.arraycopy(stored, NONCE, sealed, 0, sealed.length);
        return new String(cipher(Cipher.DECRYPT_MODE, nonce, scope, sealed), StandardCharsets.UTF_8);
    }

    /** A signature that only this server can make, with a key derived from the encryption key. */
    public byte[] sign(String text) {
        require();
        return mac(this.signing, text.getBytes(StandardCharsets.UTF_8));
    }

    private byte[] cipher(int mode, byte[] nonce, String scope, byte[] input) {
        require();
        try {
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(mode, this.key, new GCMParameterSpec(128, nonce));
            cipher.updateAAD(scope.getBytes(StandardCharsets.UTF_8));
            return cipher.doFinal(input);
        }
        catch (GeneralSecurityException ex) {
            throw new IllegalStateException("The secret cannot be read with this BOARDCRAFT_ENCRYPTION_KEY.", ex);
        }
    }

    private void require() {
        if (this.key == null) {
            throw new IllegalStateException("BOARDCRAFT_ENCRYPTION_KEY is not set.");
        }
    }

    private static byte[] mac(SecretKeySpec key, byte[] input) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(key);
            return mac.doFinal(input);
        }
        catch (GeneralSecurityException ex) {
            throw new IllegalStateException(ex);
        }
    }
}
