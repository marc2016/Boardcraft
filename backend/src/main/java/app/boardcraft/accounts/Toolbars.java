package app.boardcraft.accounts;

import java.sql.Timestamp;
import java.time.Clock;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import tools.jackson.databind.json.JsonMapper;

import app.boardcraft.web.ApiException;

/**
 * Which tools each person keeps in the toolbar, in which order. The server keeps
 * the choice as it is; only the web app knows which tools there are.
 */
@Service
public class Toolbars {

    /** The order of the tools and the ones kept behind "More tools". */
    public record Layout(List<String> order, List<String> hidden) {
    }

    private static final Pattern TOOL = Pattern.compile("[a-z][a-z0-9-]{0,31}");

    private static final int MAX_TOOLS = 64;

    private final JdbcClient jdbc;

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private final Clock clock;

    Toolbars(JdbcClient jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    /** The person's choice, or empty for the default toolbar. */
    public Optional<Layout> of(UUID accountId) {
        return this.jdbc.sql("SELECT layout::text FROM account_toolbars WHERE account_id = ?")
            .param(accountId)
            .query(String.class)
            .optional()
            .map((text) -> JSON.readValue(text, Layout.class));
    }

    public Layout save(UUID accountId, Layout layout) {
        Layout checked = check(layout);
        this.jdbc.sql("""
                INSERT INTO account_toolbars (account_id, layout, updated_at) VALUES (?, ?::jsonb, ?)
                ON CONFLICT (account_id) DO UPDATE SET layout = excluded.layout, updated_at = excluded.updated_at
                """)
            .params(accountId, JSON.writeValueAsString(checked), Timestamp.from(this.clock.instant()))
            .update();
        return checked;
    }

    public void reset(UUID accountId) {
        this.jdbc.sql("DELETE FROM account_toolbars WHERE account_id = ?").param(accountId).update();
    }

    private static Layout check(Layout layout) {
        if (layout == null || layout.order() == null || layout.hidden() == null) {
            throw invalid();
        }
        List<String> order = layout.order();
        if (order.size() > MAX_TOOLS || layout.hidden().size() > MAX_TOOLS) {
            throw invalid();
        }
        Set<String> seen = new HashSet<>();
        for (String tool : order) {
            if (tool == null || !TOOL.matcher(tool).matches() || !seen.add(tool)) {
                throw invalid();
            }
        }
        for (String tool : layout.hidden()) {
            if (tool == null || !seen.contains(tool)) {
                throw invalid();
            }
        }
        return new Layout(List.copyOf(order), List.copyOf(new LinkedHashSet<>(layout.hidden())));
    }

    private static ApiException invalid() {
        return ApiException.badRequest("invalid_toolbar", "The toolbar layout is not valid.");
    }
}
