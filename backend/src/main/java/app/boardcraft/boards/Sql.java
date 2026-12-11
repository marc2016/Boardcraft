package app.boardcraft.boards;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.UUID;

import app.boardcraft.web.ApiException;

final class Sql {

    private Sql() {
    }

    static Timestamp timestamp(Instant instant) {
        return instant != null ? Timestamp.from(instant) : null;
    }

    static Instant instant(ResultSet rs, String column) throws SQLException {
        Timestamp value = rs.getTimestamp(column);
        return value != null ? value.toInstant() : null;
    }

    /** An id from a request body. Whatever is not an id cannot name anything. */
    static UUID id(String value) {
        try {
            return UUID.fromString(value);
        }
        catch (IllegalArgumentException ex) {
            throw ApiException.notFound();
        }
    }

    /** A name for a board or a folder: 1 to 100 characters without the whitespace around it. */
    static String name(String value) {
        String name = value != null ? value.strip() : "";
        if (name.isEmpty() || name.length() > 100) {
            throw ApiException.badRequest("invalid_name", "A name has 1 to 100 characters.");
        }
        return name;
    }
}
