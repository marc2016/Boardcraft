package app.boardcraft.images;

import java.util.Optional;

import org.springframework.beans.factory.DisposableBean;

/** The store for uploaded files, if the instance has one. */
public final class FileStorage implements DisposableBean {

    private final FileStore store;

    FileStorage(FileStore store) {
        this.store = store;
    }

    public boolean available() {
        return this.store != null;
    }

    Optional<FileStore> store() {
        return Optional.ofNullable(this.store);
    }

    @Override
    public void destroy() throws Exception {
        if (this.store instanceof AutoCloseable closeable) {
            closeable.close();
        }
    }
}
