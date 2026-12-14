package app.boardcraft.instances;

import java.lang.management.ManagementFactory;
import java.lang.management.MemoryUsage;
import java.net.InetAddress;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

import javax.sql.DataSource;

import com.zaxxer.hikari.HikariDataSource;
import com.zaxxer.hikari.HikariPoolMXBean;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.info.BuildProperties;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import app.boardcraft.whiteboard.BoardRooms;

/**
 * The heartbeat of this server instance for the admin cockpit (#95): every few seconds it
 * writes its load to the database, once a minute a sample for the history. Every instance
 * reads the same tables, so the cockpit shows all of them, whichever one answers.
 */
@Component
public class ServerInstances {

    /** How often an instance reports. */
    public static final Duration BEAT = Duration.ofSeconds(5);

    /** An instance that has not reported for this long is shown as unreachable. */
    public static final Duration UNREACHABLE_AFTER = Duration.ofSeconds(30);

    /** An instance that has not reported for this long is forgotten. */
    static final Duration FORGOTTEN_AFTER = Duration.ofDays(1);

    /** How far back the cockpit shows the history. */
    public static final Duration HISTORY = Duration.ofHours(1);

    /** How long samples are kept. */
    static final Duration SAMPLES_KEPT = Duration.ofHours(2);

    private static final Logger log = LoggerFactory.getLogger(ServerInstances.class);

    /** One instance as the cockpit shows it. */
    public record Instance(UUID id, String name, String version, Instant startedAt, Instant lastSeen,
            boolean reachable, int connections, int people, int guests, int boards, long heapUsed, long heapMax,
            Integer poolActive, Integer poolMax) {
    }

    /** The load of all instances together in one minute. */
    public record Sample(Instant at, int connections, int people, int boards) {
    }

    private final UUID id = UUID.randomUUID();

    private final String name;

    private final String version;

    private final Instant startedAt;

    private final JdbcClient jdbc;

    private final BoardRooms rooms;

    private final DataSource dataSource;

    private final Clock clock;

    ServerInstances(JdbcClient jdbc, BoardRooms rooms, DataSource dataSource, Clock clock,
            ObjectProvider<BuildProperties> buildProperties) {
        this.jdbc = jdbc;
        this.rooms = rooms;
        this.dataSource = dataSource;
        this.clock = clock;
        BuildProperties build = buildProperties.getIfAvailable();
        this.version = build != null && build.getVersion() != null ? build.getVersion() : "0.0.0-dev";
        this.name = hostName();
        this.startedAt = clock.instant();
    }

    /** The id of this instance, so that the cockpit can mark the one that answered. */
    public UUID id() {
        return this.id;
    }

    /** Writes the load of this instance now. */
    @Scheduled(fixedDelay = 5, timeUnit = TimeUnit.SECONDS)
    public void beat() {
        BoardRooms.Load load = this.rooms.load();
        MemoryUsage heap = ManagementFactory.getMemoryMXBean().getHeapMemoryUsage();
        Integer poolActive = null;
        Integer poolMax = null;
        HikariDataSource hikari = hikari();
        if (hikari != null) {
            HikariPoolMXBean pool = hikari.getHikariPoolMXBean();
            if (pool != null) {
                poolActive = pool.getActiveConnections();
            }
            poolMax = hikari.getMaximumPoolSize();
        }
        this.jdbc.sql("""
                INSERT INTO server_instances (id, name, version, started_at, last_seen, connections, people, guests,
                    boards, heap_used, heap_max, pool_active, pool_max)
                VALUES (:id, :name, :version, :startedAt, :now, :connections, :people, :guests, :boards, :heapUsed,
                    :heapMax, :poolActive, :poolMax)
                ON CONFLICT (id) DO UPDATE SET last_seen = :now, connections = :connections, people = :people,
                    guests = :guests, boards = :boards, heap_used = :heapUsed, heap_max = :heapMax,
                    pool_active = :poolActive, pool_max = :poolMax
                """)
            .param("id", this.id)
            .param("name", this.name)
            .param("version", this.version)
            .param("startedAt", Timestamp.from(this.startedAt))
            .param("now", Timestamp.from(this.clock.instant()))
            .param("connections", load.connections())
            .param("people", load.people())
            .param("guests", load.guests())
            .param("boards", load.boards())
            .param("heapUsed", heap.getUsed())
            .param("heapMax", heap.getMax())
            .param("poolActive", poolActive)
            .param("poolMax", poolMax)
            .update();
    }

    /** Keeps the load of this minute for the history and forgets what is too old. */
    @Scheduled(fixedDelay = 1, timeUnit = TimeUnit.MINUTES, initialDelay = 10)
    public void sample() {
        beat();
        Instant now = this.clock.instant();
        this.jdbc.sql("""
                INSERT INTO server_load_samples (instance_id, at, connections, people, boards, heap_used)
                SELECT id, :at, connections, people, boards, heap_used FROM server_instances WHERE id = :id
                ON CONFLICT (instance_id, at) DO UPDATE SET connections = excluded.connections,
                    people = excluded.people, boards = excluded.boards, heap_used = excluded.heap_used
                """)
            .param("at", Timestamp.from(now.truncatedTo(ChronoUnit.MINUTES)))
            .param("id", this.id)
            .update();
        this.jdbc.sql("DELETE FROM server_load_samples WHERE at < ?")
            .param(Timestamp.from(now.minus(SAMPLES_KEPT)))
            .update();
        this.jdbc.sql("DELETE FROM server_instances WHERE last_seen < ?")
            .param(Timestamp.from(now.minus(FORGOTTEN_AFTER)))
            .update();
    }

    /** A clean shutdown leaves no instance behind that looks unreachable. */
    @PreDestroy
    void stop() {
        try {
            this.jdbc.sql("DELETE FROM server_instances WHERE id = ?").param(this.id).update();
        }
        catch (RuntimeException failure) {
            log.debug("Could not remove the heartbeat of this instance on shutdown.", failure);
        }
    }

    /** Every instance known, this one first, then by name. */
    public List<Instance> all() {
        Instant now = this.clock.instant();
        Instant reachableSince = now.minus(UNREACHABLE_AFTER);
        return this.jdbc.sql("""
                SELECT id, name, version, started_at, last_seen, connections, people, guests, boards, heap_used,
                    heap_max, pool_active, pool_max
                FROM server_instances ORDER BY id <> :id, name, started_at
                """)
            .param("id", this.id)
            .query((row, number) -> {
                Instant lastSeen = row.getTimestamp("last_seen").toInstant();
                return new Instance(row.getObject("id", UUID.class), row.getString("name"),
                        row.getString("version"), row.getTimestamp("started_at").toInstant(), lastSeen,
                        !lastSeen.isBefore(reachableSince), row.getInt("connections"), row.getInt("people"),
                        row.getInt("guests"), row.getInt("boards"), row.getLong("heap_used"),
                        row.getLong("heap_max"), (Integer) row.getObject("pool_active"),
                        (Integer) row.getObject("pool_max"));
            })
            .list();
    }

    /** The load of all instances together per minute of the last hour, the oldest first. */
    public List<Sample> history() {
        return this.jdbc.sql("""
                SELECT at, sum(connections) AS connections, sum(people) AS people, sum(boards) AS boards
                FROM server_load_samples WHERE at >= ? GROUP BY at ORDER BY at
                """)
            .param(Timestamp.from(this.clock.instant().minus(HISTORY)))
            .query((row, number) -> new Sample(row.getTimestamp("at").toInstant(), row.getInt("connections"),
                    row.getInt("people"), row.getInt("boards")))
            .list();
    }

    private HikariDataSource hikari() {
        try {
            return this.dataSource.isWrapperFor(HikariDataSource.class)
                    ? this.dataSource.unwrap(HikariDataSource.class) : null;
        }
        catch (SQLException failure) {
            return null;
        }
    }

    private static String hostName() {
        String host = System.getenv("HOSTNAME");
        if (host != null && !host.isBlank()) {
            return host.strip();
        }
        try {
            return InetAddress.getLocalHost().getHostName();
        }
        catch (Exception failure) {
            return "server";
        }
    }
}
