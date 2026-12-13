package app.boardcraft.images;

import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.net.URISyntaxException;
import java.nio.file.Path;
import java.time.Duration;
import java.util.Collection;
import java.util.Optional;

import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.core.checksums.RequestChecksumCalculation;
import software.amazon.awssdk.core.checksums.ResponseChecksumValidation;
import software.amazon.awssdk.core.exception.SdkException;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.http.urlconnection.UrlConnectionHttpClient;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.S3Configuration;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;
import software.amazon.awssdk.services.s3.model.S3Exception;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;

import app.boardcraft.config.BoardcraftSettings;

/**
 * Files as objects in a bucket of an S3-compatible store. Only the calls every
 * such store understands are used, Google Cloud Storage through its XML API
 * included: no checksums beyond what S3 itself requires, and one delete per
 * object instead of the batch delete that Google does not offer.
 */
final class S3FileStore implements FileStore, AutoCloseable {

    private final S3Client client;

    private final String bucket;

    /** Signs addresses for browsers, at the store's public address. */
    private final S3Presigner presigner;

    S3FileStore(BoardcraftSettings.S3 settings) {
        this.bucket = settings.bucket();
        this.presigner = S3Presigner.builder()
            .endpointOverride(settings.publicEndpoint())
            .region(Region.of(settings.region()))
            .serviceConfiguration(S3Configuration.builder().pathStyleAccessEnabled(settings.pathStyle()).build())
            .credentialsProvider(StaticCredentialsProvider
                .create(AwsBasicCredentials.create(settings.accessKey(), settings.secretKey())))
            .build();
        this.client = S3Client.builder()
            .httpClientBuilder(UrlConnectionHttpClient.builder()
                .connectionTimeout(Duration.ofSeconds(5))
                .socketTimeout(Duration.ofSeconds(30)))
            .endpointOverride(settings.endpoint())
            .region(Region.of(settings.region()))
            .forcePathStyle(settings.pathStyle())
            // Newer checksum headers are not understood by every store, Google's among them.
            .requestChecksumCalculation(RequestChecksumCalculation.WHEN_REQUIRED)
            .responseChecksumValidation(ResponseChecksumValidation.WHEN_REQUIRED)
            .credentialsProvider(StaticCredentialsProvider
                .create(AwsBasicCredentials.create(settings.accessKey(), settings.secretKey())))
            .build();
    }

    @Override
    public void put(String key, byte[] bytes, String contentType) throws IOException {
        try {
            this.client.putObject((request) -> request.bucket(this.bucket).key(key).contentType(contentType),
                    RequestBody.fromBytes(bytes));
        }
        catch (SdkException ex) {
            throw new IOException("The S3 store did not take " + key + ": " + ex.getMessage(), ex);
        }
    }

    @Override
    public Optional<InputStream> open(String key) throws IOException {
        try {
            return Optional.of(this.client.getObject((request) -> request.bucket(this.bucket).key(key)));
        }
        catch (NoSuchKeyException ex) {
            return Optional.empty();
        }
        catch (SdkException ex) {
            throw new IOException("The S3 store did not give " + key + ": " + ex.getMessage(), ex);
        }
    }

    @Override
    public void delete(Collection<String> keys) throws IOException {
        for (String key : keys) {
            try {
                // Deleting an object that is not there succeeds.
                this.client.deleteObject((request) -> request.bucket(this.bucket).key(key));
            }
            catch (SdkException ex) {
                throw new IOException("The S3 store did not delete " + key + ": " + ex.getMessage(), ex);
            }
        }
    }

    @Override
    public void putFile(String key, Path file, String contentType) throws IOException {
        try {
            this.client.putObject((request) -> request.bucket(this.bucket).key(key).contentType(contentType),
                    RequestBody.fromFile(file));
        }
        catch (SdkException ex) {
            throw new IOException("The S3 store did not take " + key + ": " + ex.getMessage(), ex);
        }
    }

    @Override
    public boolean copy(String from, String to) throws IOException {
        try {
            this.client.copyObject((request) -> request.sourceBucket(this.bucket)
                .sourceKey(from)
                .destinationBucket(this.bucket)
                .destinationKey(to));
            return true;
        }
        catch (NoSuchKeyException ex) {
            return false;
        }
        catch (SdkException ex) {
            if (ex instanceof S3Exception s3 && s3.statusCode() == 404) {
                return false;
            }
            throw new IOException("The S3 store did not copy " + from + ": " + ex.getMessage(), ex);
        }
    }

    @Override
    public Optional<Long> size(String key) throws IOException {
        try {
            return Optional.of(this.client.headObject((request) -> request.bucket(this.bucket).key(key))
                .contentLength());
        }
        catch (NoSuchKeyException ex) {
            return Optional.empty();
        }
        catch (SdkException ex) {
            if (ex instanceof S3Exception s3 && s3.statusCode() == 404) {
                return Optional.empty();
            }
            throw new IOException("The S3 store did not describe " + key + ": " + ex.getMessage(), ex);
        }
    }

    @Override
    public Optional<URI> link(String key, Duration validity) {
        try {
            return Optional.of(this.presigner
                .presignGetObject((presign) -> presign.signatureDuration(validity)
                    .getObjectRequest((request) -> request.bucket(this.bucket).key(key)))
                .url()
                .toURI());
        }
        catch (URISyntaxException | SdkException ex) {
            return Optional.empty();
        }
    }

    @Override
    public void close() {
        this.presigner.close();
        this.client.close();
    }
}
