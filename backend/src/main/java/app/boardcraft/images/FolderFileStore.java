package app.boardcraft.images;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Collection;
import java.util.Optional;

import app.boardcraft.config.InvalidSettingException;

/**
 * Files in a folder of the server, at the path of their key. A file is written
 * next to its place first and then moved there, so that nobody reads half of it.
 */
final class FolderFileStore implements FileStore {

    private final Path root;

    /** @throws InvalidSettingException if the folder cannot be created or written to */
    FolderFileStore(Path root) {
        this.root = root;
        try {
            Files.createDirectories(root);
            Path probe = Files.createTempFile(root, ".probe-", ".tmp");
            Files.delete(probe);
        }
        catch (IOException | SecurityException ex) {
            throw new InvalidSettingException("BOARDCRAFT_FILES_DIR",
                    "names the folder " + root + ", which the server cannot create or write to (" + ex + "). "
                            + "In the published container the server runs as user 10001: give it the folder, "
                            + "for example with chown 10001:10001");
        }
    }

    @Override
    public void put(String key, byte[] bytes, String contentType) throws IOException {
        Path target = resolve(key);
        Files.createDirectories(target.getParent());
        Path temporary = Files.createTempFile(target.getParent(), ".upload-", ".tmp");
        try {
            Files.write(temporary, bytes);
            try {
                Files.move(temporary, target, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
            }
            catch (AtomicMoveNotSupportedException ex) {
                Files.move(temporary, target, StandardCopyOption.REPLACE_EXISTING);
            }
        }
        finally {
            Files.deleteIfExists(temporary);
        }
    }

    @Override
    public Optional<InputStream> open(String key) throws IOException {
        try {
            return Optional.of(Files.newInputStream(resolve(key)));
        }
        catch (NoSuchFileException ex) {
            return Optional.empty();
        }
    }

    @Override
    public void putFile(String key, Path file, String contentType) throws IOException {
        Path target = resolve(key);
        Files.createDirectories(target.getParent());
        Path temporary = Files.createTempFile(target.getParent(), ".upload-", ".tmp");
        try {
            // A move within one file system takes no time; otherwise the file is copied next to its place first.
            Files.move(file, temporary, StandardCopyOption.REPLACE_EXISTING);
            moveInPlace(temporary, target);
        }
        finally {
            Files.deleteIfExists(temporary);
        }
    }

    @Override
    public boolean copy(String from, String to) throws IOException {
        Path source = resolve(from);
        if (!Files.isRegularFile(source)) {
            return false;
        }
        Path target = resolve(to);
        Files.createDirectories(target.getParent());
        Path temporary = Files.createTempFile(target.getParent(), ".copy-", ".tmp");
        try {
            Files.copy(source, temporary, StandardCopyOption.REPLACE_EXISTING);
            moveInPlace(temporary, target);
        }
        finally {
            Files.deleteIfExists(temporary);
        }
        return true;
    }

    @Override
    public Optional<Long> size(String key) throws IOException {
        Path path = resolve(key);
        return Files.isRegularFile(path) ? Optional.of(Files.size(path)) : Optional.empty();
    }

    @Override
    public Optional<Path> localFile(String key) {
        Path path = resolve(key);
        return Files.isRegularFile(path) ? Optional.of(path) : Optional.empty();
    }

    private static void moveInPlace(Path temporary, Path target) throws IOException {
        try {
            Files.move(temporary, target, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
        }
        catch (AtomicMoveNotSupportedException ex) {
            Files.move(temporary, target, StandardCopyOption.REPLACE_EXISTING);
        }
    }

    @Override
    public void delete(Collection<String> keys) throws IOException {
        for (String key : keys) {
            Files.deleteIfExists(resolve(key));
        }
    }

    /** The path of a key, which never leaves the folder. */
    private Path resolve(String key) {
        Path path = this.root.resolve(key).normalize();
        if (!path.startsWith(this.root) || path.equals(this.root)) {
            throw new IllegalArgumentException("Not a key of a file: " + key);
        }
        return path;
    }
}
