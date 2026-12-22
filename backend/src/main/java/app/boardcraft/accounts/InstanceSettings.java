package app.boardcraft.accounts;

import java.util.Arrays;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** Settings of the instance that an administrator changes while it runs. */
@Repository
public class InstanceSettings {

    private static final String REGISTRATION_OPEN = "registration_open";

    private static final String VIDEOS_ENABLED = "videos_enabled";

    private static final String NOTE_SIZE = "note_size";

    private static final String BOARD_HISTORY = "board_history";

    private static final String MCP_ENABLED = "mcp_enabled";

    private static final String API_ENABLED = "api_enabled";

    private static final String GUEST_LINKS = "guest_links";
    private static final String MIRO_IMPORT = "miro_import";

    private static final String VIDEO_UPLOAD_MB = "video_upload_mb";

    private static final String BLOCKED_EMAIL_DOMAINS = "blocked_email_domains";

    private static final String ALLOWED_EMAIL_DOMAINS = "allowed_email_domains";

    private static final String MOOD_SECRET = "mood_secret";

    private static final String ASSISTANT_ENABLED = "assistant_enabled";

    private static final String ASSISTANT_BOARD_KEYS = "assistant_board_keys";

    private static final String ASSISTANT_FOR_ALL_BOARDS = "assistant_for_all_boards";

    private static final String ASSISTANT_DAILY_LIMIT = "assistant_daily_limit";

    private static final String ASSISTANT_OWN_READS_IMAGES = "assistant_own_reads_images";

    private static final String ASSISTANT_KEEP_CONVERSATIONS = "assistant_keep_conversations";

    /** Requests a person may make per day on the server's key, until an administrator changes it. */
    public static final int DEFAULT_ASSISTANT_DAILY_LIMIT = 50;

    /** The largest daily limit an administrator or a board owner can set. */
    public static final int MAX_ASSISTANT_LIMIT = 100_000;

    /** The largest uploaded video, in megabytes, until an administrator changes it. */
    public static final int DEFAULT_VIDEO_UPLOAD_MB = 200;

    /** The largest limit for uploaded videos an administrator can set, in megabytes. */
    public static final int MAX_VIDEO_UPLOAD_MB = 2_000;

    /** The side of a new sticky note, in board units, until an administrator changes it. */
    public static final int DEFAULT_NOTE_SIZE = 144;

    /** The smallest side of a new sticky note an administrator can set. */
    public static final int MIN_NOTE_SIZE = 96;

    /** The largest side of a new sticky note an administrator can set. */
    public static final int MAX_NOTE_SIZE = 288;

    /** The grid of the board; new notes are a whole number of its steps. */
    public static final int NOTE_SIZE_STEP = 24;

    private final JdbcClient jdbc;

    InstanceSettings(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    /** Open unless an administrator closed it. */
    public boolean registrationOpen() {
        return flag(REGISTRATION_OPEN);
    }

    public void setRegistrationOpen(boolean open) {
        setFlag(REGISTRATION_OPEN, open);
    }

    /** Whether videos of YouTube and Vimeo may be put on boards and played: on unless an administrator switched them off. */
    public boolean videosEnabled() {
        return flag(VIDEOS_ENABLED);
    }

    public void setVideosEnabled(boolean enabled) {
        setFlag(VIDEOS_ENABLED, enabled);
    }

    /** Whether boards keep a history of their changes: on unless an administrator switched it off. */
    public boolean boardHistory() {
        return flag(BOARD_HISTORY);
    }

    public void setBoardHistory(boolean on) {
        setFlag(BOARD_HISTORY, on);
    }

    /** Whether AI assistants may reach boards through the MCP server: on unless an administrator switched it off. */
    public boolean mcpEnabled() {
        return flag(MCP_ENABLED);
    }

    public void setMcpEnabled(boolean enabled) {
        setFlag(MCP_ENABLED, enabled);
    }

    /** Whether scripts and tools may reach boards through the public API: on unless an administrator switched it off. */
    public boolean apiEnabled() {
        return flag(API_ENABLED);
    }

    public void setApiEnabled(boolean enabled) {
        setFlag(API_ENABLED, enabled);
    }

    /** Whether owners may let guests onto boards through guest links: off unless an administrator switched it on. */
    public boolean guestLinks() {
        return this.jdbc.sql("SELECT value FROM instance_settings WHERE key = ?")
            .param(GUEST_LINKS)
            .query(String.class)
            .optional()
            .map(Boolean::parseBoolean)
            .orElse(false);
    }

    public void setGuestLinks(boolean on) {
        setFlag(GUEST_LINKS, on);
    }

    /** Whether people may import boards from Miro: on unless an administrator switched it off. */
    public boolean miroImport() {
        return flag(MIRO_IMPORT);
    }

    public void setMiroImport(boolean on) {
        setFlag(MIRO_IMPORT, on);
    }

    /** Disposable email domains an administrator added to the bundled list. */
    public List<String> blockedEmailDomains() {
        return domains(BLOCKED_EMAIL_DOMAINS);
    }

    /** Sets the added domains; they must be {@linkplain DisposableEmailDomains#checkedDomains checked}. */
    public void setBlockedEmailDomains(List<String> domains) {
        setText(BLOCKED_EMAIL_DOMAINS, String.join("\n", domains));
    }

    /** Email domains an administrator allowed although the list calls them disposable. */
    public List<String> allowedEmailDomains() {
        return domains(ALLOWED_EMAIL_DOMAINS);
    }

    /** Sets the allowed domains; they must be {@linkplain DisposableEmailDomains#checkedDomains checked}. */
    public void setAllowedEmailDomains(List<String> domains) {
        setText(ALLOWED_EMAIL_DOMAINS, String.join("\n", domains));
    }

    /**
     * The secret that the keys of sliders on mood meters are derived from: made
     * at random on first use and kept, so that a person finds their sliders again.
     */
    public byte[] moodSecret() {
        byte[] fresh = new byte[32];
        new java.security.SecureRandom().nextBytes(fresh);
        this.jdbc.sql("INSERT INTO instance_settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO NOTHING")
            .params(MOOD_SECRET, java.util.Base64.getEncoder().encodeToString(fresh))
            .update();
        String stored = this.jdbc.sql("SELECT value FROM instance_settings WHERE key = ?")
            .param(MOOD_SECRET)
            .query(String.class)
            .single();
        return java.util.Base64.getDecoder().decode(stored);
    }

    private List<String> domains(String key) {
        return this.jdbc.sql("SELECT value FROM instance_settings WHERE key = ?")
            .param(key)
            .query(String.class)
            .optional()
            .map((value) -> Arrays.stream(value.split("\n")).filter((line) -> !line.isBlank()).toList())
            .orElse(List.of());
    }

    private void setText(String key, String value) {
        this.jdbc.sql("""
                INSERT INTO instance_settings (key, value) VALUES (?, ?)
                ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
                """).params(key, value).update();
    }

    /** A setting that is on unless it was switched off. */
    /** Whether the AI assistant on boards is offered at all: on unless an administrator switched it off. */
    public boolean assistantEnabled() {
        return flag(ASSISTANT_ENABLED);
    }

    public void setAssistantEnabled(boolean enabled) {
        setFlag(ASSISTANT_ENABLED, enabled);
    }

    /** Whether owners may store a key of their own for a board: on unless an administrator switched it off. */
    public boolean assistantBoardKeys() {
        return flag(ASSISTANT_BOARD_KEYS);
    }

    public void setAssistantBoardKeys(boolean allowed) {
        setFlag(ASSISTANT_BOARD_KEYS, allowed);
    }

    /** Whether boards without a key of their own use the server's: on unless an administrator switched it off. */
    public boolean assistantForAllBoards() {
        return flag(ASSISTANT_FOR_ALL_BOARDS);
    }

    public void setAssistantForAllBoards(boolean on) {
        setFlag(ASSISTANT_FOR_ALL_BOARDS, on);
    }

    /**
     * Whether the model of an own server reads images: off unless an administrator said so, because the list of
     * models of such a server does not tell.
     */
    public boolean assistantOwnReadsImages() {
        return this.jdbc.sql("SELECT value FROM instance_settings WHERE key = ?")
            .param(ASSISTANT_OWN_READS_IMAGES)
            .query(String.class)
            .optional()
            .map(Boolean::parseBoolean)
            .orElse(false);
    }

    public void setAssistantOwnReadsImages(boolean on) {
        setFlag(ASSISTANT_OWN_READS_IMAGES, on);
    }

    /**
     * Whether a person's conversation with the assistant is kept on the server, for that person only: on unless an
     * administrator switched it off.
     */
    public boolean assistantKeepsConversations() {
        return flag(ASSISTANT_KEEP_CONVERSATIONS);
    }

    public void setAssistantKeepsConversations(boolean on) {
        setFlag(ASSISTANT_KEEP_CONVERSATIONS, on);
    }

    /** Requests a person may make per day on the server's key. */
    public int assistantDailyLimit() {
        return this.jdbc.sql("SELECT value FROM instance_settings WHERE key = ?")
            .param(ASSISTANT_DAILY_LIMIT)
            .query(String.class)
            .optional()
            .map(Integer::parseInt)
            .orElse(DEFAULT_ASSISTANT_DAILY_LIMIT);
    }

    public void setAssistantDailyLimit(int limit) {
        this.jdbc.sql("""
                INSERT INTO instance_settings (key, value) VALUES (?, ?)
                ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
                """).params(ASSISTANT_DAILY_LIMIT, Integer.toString(limit)).update();
    }

    private boolean flag(String key) {
        return this.jdbc.sql("SELECT value FROM instance_settings WHERE key = ?")
            .param(key)
            .query(String.class)
            .optional()
            .map(Boolean::parseBoolean)
            .orElse(true);
    }

    private void setFlag(String key, boolean on) {
        this.jdbc.sql("""
                INSERT INTO instance_settings (key, value) VALUES (?, ?)
                ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
                """).params(key, Boolean.toString(on)).update();
    }

    /** The largest video file editors may upload, in megabytes; 0 means no uploads. */
    public int videoUploadMb() {
        return this.jdbc.sql("SELECT value FROM instance_settings WHERE key = ?")
            .param(VIDEO_UPLOAD_MB)
            .query(String.class)
            .optional()
            .flatMap(InstanceSettings::parse)
            .filter(InstanceSettings::validVideoUploadMb)
            .orElse(DEFAULT_VIDEO_UPLOAD_MB);
    }

    /** The largest video file editors may upload, in bytes; 0 means no uploads. */
    public long videoUploadBytes() {
        return videoUploadMb() * 1024L * 1024L;
    }

    /** Sets the largest video file; it must be {@linkplain #validVideoUploadMb valid}. */
    public void setVideoUploadMb(int megabytes) {
        if (!validVideoUploadMb(megabytes)) {
            throw new IllegalArgumentException("Invalid video limit " + megabytes);
        }
        this.jdbc.sql("""
                INSERT INTO instance_settings (key, value) VALUES (?, ?)
                ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
                """).params(VIDEO_UPLOAD_MB, Integer.toString(megabytes)).update();
    }

    public static boolean validVideoUploadMb(int megabytes) {
        return megabytes >= 0 && megabytes <= MAX_VIDEO_UPLOAD_MB;
    }

    /** The side of a new sticky note, in board units. */
    public int noteSize() {
        return this.jdbc.sql("SELECT value FROM instance_settings WHERE key = ?")
            .param(NOTE_SIZE)
            .query(String.class)
            .optional()
            .flatMap(InstanceSettings::parse)
            .filter(InstanceSettings::validNoteSize)
            .orElse(DEFAULT_NOTE_SIZE);
    }

    /** Sets the side of new sticky notes; it must be {@linkplain #validNoteSize valid}. */
    public void setNoteSize(int size) {
        if (!validNoteSize(size)) {
            throw new IllegalArgumentException("Invalid note size " + size);
        }
        this.jdbc.sql("""
                INSERT INTO instance_settings (key, value) VALUES (?, ?)
                ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
                """).params(NOTE_SIZE, Integer.toString(size)).update();
    }

    /** Whether a side lies in the range administrators may set and on the grid. */
    public static boolean validNoteSize(int size) {
        return size >= MIN_NOTE_SIZE && size <= MAX_NOTE_SIZE && size % NOTE_SIZE_STEP == 0;
    }

    private static Optional<Integer> parse(String value) {
        try {
            return Optional.of(Integer.parseInt(value));
        }
        catch (NumberFormatException ex) {
            return Optional.empty();
        }
    }
}
