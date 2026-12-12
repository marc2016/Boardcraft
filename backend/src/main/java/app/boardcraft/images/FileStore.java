package app.boardcraft.images;

import java.io.IOException;
import java.io.InputStream;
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
}
