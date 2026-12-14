package app.boardcraft.boards;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import app.boardcraft.accounts.InstanceSettings;
import app.boardcraft.config.BoardcraftSettings;
import app.boardcraft.web.ApiException;

import static app.boardcraft.boards.Sql.instant;
import static app.boardcraft.boards.Sql.timestamp;

/**
 * Links that let people onto a board as guests, without an account (#13). A
 * guest is no account and no member: the browser keeps the guest's id and a
 * secret in a cookie of its own, and only the guest endpoints and the guest
 * socket know it. A link works while it is neither revoked nor run out, its
 * board is not in the trash and guest links are switched on for the instance.
 */
@Service
public class GuestLinks {

    /** The longest name a guest can give. */
    public static final int MAX_NAME = 40;

    /** How long the browser keeps the cookie of a link that works until it is revoked. */
    static final Duration OPEN_ENDED_COOKIE = Duration.ofDays(30);

    /** How long a link works, as the owner picks it. */
    public enum Lifetime {

        DAY("1d", Duration.ofDays(1)), WEEK("7d", Duration.ofDays(7)), MONTH("30d", Duration.ofDays(30)),
        UNTIL_REVOKED("none", null);

        private final String key;

        private final Duration duration;

        Lifetime(String key, Duration duration) {
            this.key = key;
            this.duration = duration;
        }

        public static Lifetime of(String key) {
            for (Lifetime lifetime : values()) {
                if (lifetime.key.equals(key)) {
                    return lifetime;
                }
            }
            throw ApiException.badRequest("invalid_lifetime", "Choose how long the link works.");
        }
    }

    public record Guest(UUID id, String name, Instant joinedAt, Instant lastSeenAt) {
    }

    /** A link as its owner sees it. */
    public record GuestLink(UUID id, Role role, String url, Instant createdAt, Instant endsAt, List<Guest> guests) {
    }

    /** A link that works, as the guest endpoints need it. */
    public record Link(UUID id, UUID boardId, String boardName, Role role, Instant endsAt) {

        /** The name of the cookie that holds the guest of this link. */
        public String cookie() {
            return cookieName(this.id);
        }
    }

    /** A guest on a link that works. */
    public record Visitor(UUID guestId, String name, Link link) {
    }

    /** A new guest: the cookie to set and how long the browser keeps it. */
    public record Joined(Visitor visitor, String cookieValue, Duration cookieLifetime) {
    }

    /** Guests of one board, or of every board for {@code boardId} null, have to be checked again at once. */
    public record GuestsChanged(UUID boardId) {
    }

    private final JdbcClient jdbc;

    private final BoardAccess access;

    private final BoardMembers members;

    private final InstanceSettings instanceSettings;

    private final BoardcraftSettings settings;

    private final ApplicationEventPublisher events;

    private final Clock clock;

    private final SecureRandom random = new SecureRandom();

    GuestLinks(JdbcClient jdbc, BoardAccess access, BoardMembers members, InstanceSettings instanceSettings,
            BoardcraftSettings settings, ApplicationEventPublisher events, Clock clock) {
        this.jdbc = jdbc;
        this.access = access;
        this.members = members;
        this.instanceSettings = instanceSettings;
        this.settings = settings;
        this.events = events;
        this.clock = clock;
    }

    public static String cookieName(UUID linkId) {
        return "BG_" + linkId.toString().replace("-", "");
    }

    /** Whether owners may create guest links and guests may use them. */
    public boolean available() {
        return this.instanceSettings.guestLinks();
    }

    /** Switches guest links on or off for the instance; switching off takes every guest off at once. */
    @Transactional
    public void setAvailable(boolean on) {
        this.instanceSettings.setGuestLinks(on);
        this.events.publishEvent(new GuestsChanged(null));
    }

    // ---- For the owner --------------------------------------------------------------

    /** The links of a board that have not run out, with their guests; for its owner. */
    public List<GuestLink> of(UUID boardId, UUID ownerId) {
        this.access.require(boardId, ownerId, Role.OWNER);
        Timestamp now = timestamp(this.clock.instant());
        Map<UUID, List<Guest>> guests = new LinkedHashMap<>();
        this.jdbc.sql("""
                SELECT g.id, g.link_id, g.name, g.joined_at, g.last_seen_at FROM board_guests g
                JOIN board_guest_links l ON l.id = g.link_id WHERE l.board_id = ? ORDER BY g.joined_at
                """)
            .param(boardId)
            .query((rs, row) -> {
                guests.computeIfAbsent(rs.getObject("link_id", UUID.class), (key) -> new ArrayList<>())
                    .add(new Guest(rs.getObject("id", UUID.class), rs.getString("name"), instant(rs, "joined_at"),
                            instant(rs, "last_seen_at")));
                return null;
            })
            .list();
        return this.jdbc.sql("""
                SELECT id, role, token, created_at, ends_at FROM board_guest_links
                WHERE board_id = ? AND (ends_at IS NULL OR ends_at > ?) ORDER BY role
                """)
            .params(boardId, now)
            .query((rs, row) -> map(rs, guests))
            .list();
    }

    /** The link of the board for the role; a new one if there is none that works yet. */
    @Transactional
    public GuestLink create(UUID boardId, UUID ownerId, Role role, Lifetime lifetime) {
        this.access.require(boardId, ownerId, Role.OWNER);
        if (!available()) {
            throw switchedOff();
        }
        Instant now = this.clock.instant();
        // A link that ran out makes room for a new one; its guests went with it already.
        this.jdbc.sql("DELETE FROM board_guest_links WHERE board_id = ? AND role = ? AND ends_at <= ?")
            .params(boardId, role.key(), timestamp(now))
            .update();
        this.jdbc.sql("""
                INSERT INTO board_guest_links (id, board_id, role, token, created_by, created_at, ends_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT (board_id, role) DO NOTHING
                """)
            .params(UUID.randomUUID(), boardId, role.key(), secret(), ownerId, timestamp(now),
                    lifetime.duration == null ? null : timestamp(now.plus(lifetime.duration)))
            .update();
        return of(boardId, ownerId).stream().filter((link) -> link.role() == role).findFirst().orElseThrow();
    }

    @Transactional
    public void revoke(UUID boardId, UUID ownerId, UUID linkId) {
        this.access.require(boardId, ownerId, Role.OWNER);
        int deleted = this.jdbc.sql("DELETE FROM board_guest_links WHERE id = ? AND board_id = ?")
            .params(linkId, boardId)
            .update();
        if (deleted == 0) {
            throw ApiException.notFound();
        }
        this.events.publishEvent(new GuestsChanged(boardId));
    }

    /** Takes one guest off the board; the link keeps working for others. */
    @Transactional
    public void remove(UUID boardId, UUID ownerId, UUID guestId) {
        this.access.require(boardId, ownerId, Role.OWNER);
        int deleted = this.jdbc.sql("""
                DELETE FROM board_guests g USING board_guest_links l
                WHERE g.id = ? AND l.id = g.link_id AND l.board_id = ?
                """)
            .params(guestId, boardId)
            .update();
        if (deleted == 0) {
            throw ApiException.notFound();
        }
        this.events.publishEvent(new GuestsChanged(boardId));
    }

    // ---- For guests -----------------------------------------------------------------

    /** The link, if it works. Every link that does not is the same to the person: no longer valid. */
    public Optional<Link> find(String token) {
        if (token == null || token.isEmpty() || token.length() > 100 || !available()) {
            return Optional.empty();
        }
        return this.jdbc.sql("""
                SELECT l.id, l.board_id, b.name, l.role, l.ends_at FROM board_guest_links l
                JOIN boards b ON b.id = l.board_id AND b.deleted_at IS NULL
                WHERE l.token = ? AND (l.ends_at IS NULL OR l.ends_at > ?)
                """)
            .params(token, timestamp(this.clock.instant()))
            .query((rs, row) -> new Link(rs.getObject("id", UUID.class), rs.getObject("board_id", UUID.class),
                    rs.getString("name"), Role.of(rs.getString("role")), instant(rs, "ends_at")))
            .optional();
    }

    public Link require(String token) {
        return find(token).orElseThrow(GuestLinks::invalid);
    }

    /** Makes a new guest of a link that works. */
    @Transactional
    public Joined join(String token, String name) {
        String trimmed = name == null ? "" : name.strip();
        if (trimmed.isEmpty() || trimmed.codePointCount(0, trimmed.length()) > MAX_NAME
                || trimmed.chars().anyMatch(Character::isISOControl)) {
            throw ApiException.badRequest("invalid_guest_name",
                    "Give a name of 1 to %d characters.".formatted(MAX_NAME));
        }
        Link link = require(token);
        UUID guestId = UUID.randomUUID();
        String secret = secret();
        Instant now = this.clock.instant();
        this.jdbc.sql("""
                INSERT INTO board_guests (id, link_id, name, secret_hash, joined_at, last_seen_at)
                VALUES (?, ?, ?, ?, ?, ?)
                """)
            .params(guestId, link.id(), trimmed, hash(secret), timestamp(now), timestamp(now))
            .update();
        Duration lifetime = link.endsAt() == null ? OPEN_ENDED_COOKIE : Duration.between(now, link.endsAt());
        return new Joined(new Visitor(guestId, trimmed, link), guestId + "." + secret, lifetime);
    }

    // ---- For people with an account (#307) -----------------------------------------

    /** The role a signed-in person already has on the board of a link that works, if any. */
    public Optional<Role> memberRole(Link link, UUID accountId) {
        return this.members.roleOf(link.boardId(), accountId);
    }

    /**
     * Makes a signed-in person a member of the board with the role of the link,
     * while the link works, as an invite link does: a role they already have is
     * never lowered. The membership stays when the link ends; the owner removes it
     * in the list of members.
     * @return the board and the person's role on it now
     */
    @Transactional
    public AccountJoined joinWithAccount(String token, UUID accountId) {
        Link link = require(token);
        Role role = this.members.join(link.boardId(), accountId, link.role());
        return new AccountJoined(link.boardId(), role);
    }

    /** A person with an account who joined through a guest link. */
    public record AccountJoined(UUID boardId, Role role) {
    }

    /** The guest a cookie stands for, on a link that works; the guest was seen now. */
    @Transactional
    public Optional<Visitor> visitor(String token, String cookieValue) {
        Optional<Link> link = find(token);
        if (link.isEmpty() || cookieValue == null) {
            return Optional.empty();
        }
        int dot = cookieValue.indexOf('.');
        if (dot <= 0) {
            return Optional.empty();
        }
        UUID guestId;
        try {
            guestId = UUID.fromString(cookieValue.substring(0, dot));
        }
        catch (IllegalArgumentException ex) {
            return Optional.empty();
        }
        byte[] given = hash(cookieValue.substring(dot + 1));
        Optional<String> name = this.jdbc.sql("SELECT name, secret_hash FROM board_guests WHERE id = ? AND link_id = ?")
            .params(guestId, link.get().id())
            .query((rs, row) -> MessageDigest.isEqual(rs.getBytes("secret_hash"), given) ? rs.getString("name")
                    : null)
            .optional();
        if (name.isEmpty()) {
            return Optional.empty();
        }
        this.jdbc.sql("UPDATE board_guests SET last_seen_at = ? WHERE id = ?")
            .params(timestamp(this.clock.instant()), guestId)
            .update();
        return Optional.of(new Visitor(guestId, name.get(), link.get()));
    }

    /** The role of a guest on the board, if the guest and the link still work; empty otherwise. */
    public Optional<Role> stillThere(UUID guestId, UUID boardId) {
        if (!available()) {
            return Optional.empty();
        }
        return this.jdbc.sql("""
                SELECT l.role FROM board_guests g
                JOIN board_guest_links l ON l.id = g.link_id
                JOIN boards b ON b.id = l.board_id AND b.deleted_at IS NULL
                WHERE g.id = ? AND l.board_id = ? AND (l.ends_at IS NULL OR l.ends_at > ?)
                """)
            .params(guestId, boardId, timestamp(this.clock.instant()))
            .query((rs, row) -> Role.of(rs.getString("role")))
            .optional();
    }

    private GuestLink map(ResultSet rs, Map<UUID, List<Guest>> guests) throws SQLException {
        UUID id = rs.getObject("id", UUID.class);
        return new GuestLink(id, Role.of(rs.getString("role")), this.settings.link("/guest/" + rs.getString("token")),
                instant(rs, "created_at"), instant(rs, "ends_at"), guests.getOrDefault(id, List.of()));
    }

    private String secret() {
        byte[] secret = new byte[32];
        this.random.nextBytes(secret);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(secret);
    }

    private static byte[] hash(String secret) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(secret.getBytes(StandardCharsets.UTF_8));
        }
        catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }

    private static ApiException invalid() {
        return new ApiException(HttpStatus.NOT_FOUND, "guest_link_invalid", "This guest link is no longer valid.");
    }

    private static ApiException switchedOff() {
        return new ApiException(HttpStatus.CONFLICT, "guest_links_off", "Guest links are switched off.");
    }
}
