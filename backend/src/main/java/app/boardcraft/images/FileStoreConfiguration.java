package app.boardcraft.images;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import app.boardcraft.config.BoardcraftSettings;

/** Makes the store for uploaded files that the settings ask for, or none. */
@Configuration(proxyBeanMethods = false)
class FileStoreConfiguration {

    private static final Logger log = LoggerFactory.getLogger(FileStoreConfiguration.class);

    @Bean
    FileStorage fileStorage(BoardcraftSettings settings) {
        return new FileStorage(settings.files().map(FileStoreConfiguration::store).orElse(null));
    }

    private static FileStore store(BoardcraftSettings.Files files) {
        return switch (files) {
            case BoardcraftSettings.Folder folder -> {
                log.info("Keeping uploaded files in the folder {}", folder.path());
                yield new FolderFileStore(folder.path());
            }
            case BoardcraftSettings.S3 s3 -> {
                log.info("Keeping uploaded files in the S3 bucket {} at {}", s3.bucket(), s3.endpoint());
                yield new S3FileStore(s3);
            }
        };
    }
}
