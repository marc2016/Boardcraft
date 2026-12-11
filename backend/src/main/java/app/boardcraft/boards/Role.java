package app.boardcraft.boards;

import java.util.Locale;

import app.boardcraft.web.ApiException;

/** What a member may do on a board, from most to least. */
public enum Role {

    OWNER, EDITOR, VIEWER;

    public boolean atLeast(Role minimum) {
        return ordinal() <= minimum.ordinal();
    }

    /** The name as stored and as used in the API. */
    public String key() {
        return name().toLowerCase(Locale.ROOT);
    }

    static Role of(String key) {
        return valueOf(key.toUpperCase(Locale.ROOT));
    }

    /** A role that can be given to somebody: editor or viewer. */
    public static Role assignable(String key) {
        if ("editor".equals(key)) {
            return EDITOR;
        }
        if ("viewer".equals(key)) {
            return VIEWER;
        }
        throw ApiException.badRequest("invalid_role", "The role has to be \"editor\" or \"viewer\".");
    }
}
