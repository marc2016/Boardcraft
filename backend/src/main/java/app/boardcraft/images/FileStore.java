package app.boardcraft.images;

import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.nio.file.Path;
import java.time.Duration;
import java.util.Collection;
import java.util.Optional;

/**
 * Where uploaded files are kept: a folder of the server or a bucket of an
 * S3-compatible store. Files are written once under a key and never changed.
 */
public interface FileStore {

    /** Keeps the bytes under the key. @throws IOException when the store cannot take them */
    void put(String key, byte[] bytes, String contentType) throws IOException;

    /** The file under the key, or empty if there is none. @throws IOException when the store cannot be read */
    Optional<InputStream> open(String key) throws IOException;

    /** Removes the files; keys without a file are ignored. @throws IOException when the store cannot be reached */
    void delete(Collection<String> keys) throws IOException;

    /**
     * Keeps the file under the key, without reading it into memory. The file may
     * be moved away, so the caller must not use it afterwards.
     * @throws IOException when the store cannot take it
     */
    void putFile(String key, Path file, String contentType) throws IOException;

    /**
     * Copies a file to another key inside the store.
     * @return false if there is no file under {@code from}
     * @throws IOException when the store cannot copy it
     */
    boolean copy(String from, String to) throws IOException;

    /** The size of the file under the key, or empty if there is none. @throws IOException when the store cannot be reached */
    Optional<Long> size(String key) throws IOException;

    /**
     * An address under which browsers get the file directly from the store for a
     * while, or empty if the store does not hand out such addresses.
     */
    default Optional<URI> link(String key, Duration validity) {
        return Optional.empty();
    }

    /** The file of the key in the server's own file system, or empty if the store is not a folder. */
    default Optional<Path> localFile(String key) {
        return Optional.empty();
    }
}
