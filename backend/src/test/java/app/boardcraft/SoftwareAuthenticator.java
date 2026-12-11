package app.boardcraft;

import java.io.ByteArrayOutputStream;
import java.math.BigInteger;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.security.Signature;
import java.security.interfaces.ECPublicKey;
import java.security.spec.ECGenParameterSpec;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import com.jayway.jsonpath.JsonPath;

/**
 * A passkey in software, together with the part a browser plays: it answers the
 * server's options with the JSON that {@code PublicKeyCredential.toJSON()}
 * produces in a browser. It holds one ES256 key and attests with the format
 * "none", as platform authenticators commonly do.
 */
final class SoftwareAuthenticator {

    private static final int USER_PRESENT = 0x01;

    private static final int USER_VERIFIED = 0x04;

    private static final int ATTESTED_CREDENTIAL_DATA = 0x40;

    private final String origin;

    private final KeyPair keyPair;

    private final byte[] credentialId = new byte[32];

    private byte[] userHandle;

    private int signatureCount;

    /** @param origin the origin the browser reports, e.g. {@code http://localhost:8080} */
    SoftwareAuthenticator(String origin) {
        this.origin = origin;
        new SecureRandom().nextBytes(this.credentialId);
        try {
            KeyPairGenerator generator = KeyPairGenerator.getInstance("EC");
            generator.initialize(new ECGenParameterSpec("secp256r1"));
            this.keyPair = generator.generateKeyPair();
        }
        catch (GeneralSecurityException ex) {
            throw new IllegalStateException(ex);
        }
    }

    String credentialId() {
        return base64Url(this.credentialId);
    }

    /** What {@code navigator.credentials.create()} returns for the server's creation options. */
    Map<String, Object> create(String creationOptionsJson) {
        String challenge = JsonPath.read(creationOptionsJson, "$.challenge");
        String relyingPartyId = JsonPath.read(creationOptionsJson, "$.rp.id");
        this.userHandle = Base64.getUrlDecoder().decode(JsonPath.<String>read(creationOptionsJson, "$.user.id"));
        byte[] clientData = clientData("webauthn.create", challenge);

        ByteArrayOutputStream authenticatorData = new ByteArrayOutputStream();
        authenticatorData.writeBytes(sha256(relyingPartyId.getBytes(StandardCharsets.UTF_8)));
        authenticatorData.write(USER_PRESENT | USER_VERIFIED | ATTESTED_CREDENTIAL_DATA);
        authenticatorData.writeBytes(counter());
        authenticatorData.writeBytes(new byte[16]); // AAGUID: none
        authenticatorData.write(this.credentialId.length >> 8);
        authenticatorData.write(this.credentialId.length);
        authenticatorData.writeBytes(this.credentialId);
        authenticatorData.writeBytes(coseKey());

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("clientDataJSON", base64Url(clientData));
        response.put("attestationObject", base64Url(attestationObject(authenticatorData.toByteArray())));
        response.put("authenticatorData", base64Url(authenticatorData.toByteArray()));
        response.put("transports", List.of("internal"));
        response.put("publicKeyAlgorithm", -7);
        response.put("publicKey", base64Url(this.keyPair.getPublic().getEncoded()));
        return credential(response, Map.of("credProps", Map.of("rk", true)));
    }

    /** What {@code navigator.credentials.get()} returns for the server's request options. */
    Map<String, Object> get(String requestOptionsJson) {
        String challenge = JsonPath.read(requestOptionsJson, "$.challenge");
        String relyingPartyId = JsonPath.read(requestOptionsJson, "$.rpId");
        byte[] clientData = clientData("webauthn.get", challenge);
        this.signatureCount++;

        ByteArrayOutputStream authenticatorData = new ByteArrayOutputStream();
        authenticatorData.writeBytes(sha256(relyingPartyId.getBytes(StandardCharsets.UTF_8)));
        authenticatorData.write(USER_PRESENT | USER_VERIFIED);
        authenticatorData.writeBytes(counter());

        ByteArrayOutputStream signed = new ByteArrayOutputStream();
        signed.writeBytes(authenticatorData.toByteArray());
        signed.writeBytes(sha256(clientData));

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("clientDataJSON", base64Url(clientData));
        response.put("authenticatorData", base64Url(authenticatorData.toByteArray()));
        response.put("signature", base64Url(sign(signed.toByteArray())));
        response.put("userHandle", base64Url(this.userHandle));
        return credential(response, Map.of());
    }

    private Map<String, Object> credential(Map<String, Object> response, Map<String, Object> extensionResults) {
        Map<String, Object> credential = new LinkedHashMap<>();
        credential.put("id", credentialId());
        credential.put("rawId", credentialId());
        credential.put("type", "public-key");
        credential.put("authenticatorAttachment", "platform");
        credential.put("clientExtensionResults", extensionResults);
        credential.put("response", response);
        return credential;
    }

    private byte[] clientData(String type, String challenge) {
        return ("{\"type\":\"" + type + "\",\"challenge\":\"" + challenge + "\",\"origin\":\"" + this.origin
                + "\",\"crossOrigin\":false}")
            .getBytes(StandardCharsets.UTF_8);
    }

    private byte[] counter() {
        return new byte[] { (byte) (this.signatureCount >> 24), (byte) (this.signatureCount >> 16),
                (byte) (this.signatureCount >> 8), (byte) this.signatureCount };
    }

    /** The public key as a COSE_Key: {1: 2 (EC2), 3: -7 (ES256), -1: 1 (P-256), -2: x, -3: y}, in CBOR. */
    private byte[] coseKey() {
        ECPublicKey publicKey = (ECPublicKey) this.keyPair.getPublic();
        ByteArrayOutputStream cbor = new ByteArrayOutputStream();
        cbor.write(0xA5);
        cbor.write(0x01);
        cbor.write(0x02);
        cbor.write(0x03);
        cbor.write(0x26);
        cbor.write(0x20);
        cbor.write(0x01);
        cbor.write(0x21);
        writeByteString(cbor, coordinate(publicKey.getW().getAffineX()));
        cbor.write(0x22);
        writeByteString(cbor, coordinate(publicKey.getW().getAffineY()));
        return cbor.toByteArray();
    }

    /** {"fmt": "none", "attStmt": {}, "authData": bytes}, in CBOR. */
    private static byte[] attestationObject(byte[] authenticatorData) {
        ByteArrayOutputStream cbor = new ByteArrayOutputStream();
        cbor.write(0xA3);
        writeText(cbor, "fmt");
        writeText(cbor, "none");
        writeText(cbor, "attStmt");
        cbor.write(0xA0);
        writeText(cbor, "authData");
        writeByteString(cbor, authenticatorData);
        return cbor.toByteArray();
    }

    private static void writeText(ByteArrayOutputStream cbor, String text) {
        cbor.write(0x60 | text.length());
        cbor.writeBytes(text.getBytes(StandardCharsets.US_ASCII));
    }

    private static void writeByteString(ByteArrayOutputStream cbor, byte[] bytes) {
        if (bytes.length < 24) {
            cbor.write(0x40 | bytes.length);
        }
        else if (bytes.length < 256) {
            cbor.write(0x58);
            cbor.write(bytes.length);
        }
        else {
            cbor.write(0x59);
            cbor.write(bytes.length >> 8);
            cbor.write(bytes.length);
        }
        cbor.writeBytes(bytes);
    }

    private static byte[] coordinate(BigInteger value) {
        byte[] bytes = value.toByteArray();
        byte[] fixed = new byte[32];
        int length = Math.min(bytes.length, 32);
        System.arraycopy(bytes, bytes.length - length, fixed, 32 - length, length);
        return fixed;
    }

    private byte[] sign(byte[] data) {
        try {
            Signature signature = Signature.getInstance("SHA256withECDSA");
            signature.initSign(this.keyPair.getPrivate());
            signature.update(data);
            return signature.sign();
        }
        catch (GeneralSecurityException ex) {
            throw new IllegalStateException(ex);
        }
    }

    private static byte[] sha256(byte[] data) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(data);
        }
        catch (GeneralSecurityException ex) {
            throw new IllegalStateException(ex);
        }
    }

    private static String base64Url(byte[] bytes) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
