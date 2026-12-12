package app.boardcraft.boards;

import java.util.concurrent.TimeUnit;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

import app.boardcraft.images.BoardImages;

/** Empties the trash of what has been in it for too long: at start and every hour. */
@Configuration(proxyBeanMethods = false)
@EnableScheduling
class BoardPurge {

    private static final Logger log = LoggerFactory.getLogger(BoardPurge.class);

    private final Boards boards;

    private final BoardImages images;

    BoardPurge(Boards boards, BoardImages images) {
        this.boards = boards;
        this.images = images;
    }

    @Scheduled(fixedDelay = 1, timeUnit = TimeUnit.HOURS)
    void run() {
        int deleted = this.boards.purge();
        if (deleted > 0) {
            log.info("Deleted {} board(s) that were in the trash for more than {} days.", deleted,
                    Boards.TRASH_RETENTION.toDays());
        }
        int images = this.images.purge();
        if (images > 0) {
            log.info("Removed {} image(s) that no element shows any more.", images);
        }
    }
}
