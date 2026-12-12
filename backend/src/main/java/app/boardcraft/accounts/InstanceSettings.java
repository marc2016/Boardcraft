package app.boardcraft.accounts;

import java.util.Optional;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** Settings of the instance that an administrator changes while it runs. */
@Repository
public class InstanceSettings {

    private static final String REGISTRATION_OPEN = "registration_open";

    private static final String NOTE_SIZE = "note_size";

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
        return this.jdbc.sql("SELECT value FROM instance_settings WHERE key = ?")
            .param(REGISTRATION_OPEN)
            .query(String.class)
            .optional()
            .map(Boolean::parseBoolean)
            .orElse(true);
    }

    public void setRegistrationOpen(boolean open) {
        this.jdbc.sql("""
                INSERT INTO instance_settings (key, value) VALUES (?, ?)
                ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
                """).params(REGISTRATION_OPEN, Boolean.toString(open)).update();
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
