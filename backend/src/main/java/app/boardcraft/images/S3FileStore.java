package app.boardcraft.images;

import java.io.IOException;
import java.io.InputStream;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.core.exception.SdkException;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.http.urlconnection.UrlConnectionHttpClient;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.Delete;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;
import software.amazon.awssdk.services.s3.model.ObjectIdentifier;

import app.boardcraft.config.BoardcraftSettings;

/** Files as objects in a bucket of an S3-compatible store. */
final class S3FileStore implements FileStore, AutoCloseable {

    /** The most keys one request may delete. */
    private static final int DELETE_BATCH = 1000;

    private final S3Client client;

    private final String bucket;

    S3FileStore(BoardcraftSettings.S3 settings) {
        this.bucket = settings.bucket();
        this.client = S3Client.builder()
            .httpClientBuilder(UrlConnectionHttpClient.builder()
                .connectionTimeout(Duration.ofSeconds(5))
                .socketTimeout(Duration.ofSeconds(30)))
            .endpointOverride(settings.endpoint())
            .region(Region.of(settings.region()))
            .forcePathStyle(settings.pathStyle())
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
        List<String> all = new ArrayList<>(keys);
        for (int from = 0; from < all.size(); from += DELETE_BATCH) {
            List<ObjectIdentifier> batch = all.subList(from, Math.min(from + DELETE_BATCH, all.size()))
                .stream()
                .map((key) -> ObjectIdentifier.builder().key(key).build())
                .toList();
            try {
                this.client.deleteObjects((request) -> request.bucket(this.bucket)
                    .delete(Delete.builder().objects(batch).quiet(true).build()));
            }
            catch (SdkException ex) {
                throw new IOException("The S3 store did not delete files: " + ex.getMessage(), ex);
            }
        }
    }

    @Override
    public void close() {
        this.client.close();
    }
}
