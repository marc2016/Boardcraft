package app.boardcraft.accounts;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/**
 * Finds accounts for the administration in the database: searched in the name and
 * the address, filtered, sorted and a page at a time, so that large instances need
 * not send every account to the browser.
 */
@Component
public class AccountSearch {

    /** The most accounts one page holds. */
    public static final int MAX_LIMIT = 100;

    /** Which accounts are shown; the names are the ones the web app sends. */
    public enum Filter {

        ALL("TRUE"), ADMINS("a.admin"), DISABLED("a.disabled_at IS NOT NULL"),
        UNCONFIRMED("a.email_confirmed_at IS NULL"), NEVER_SIGNED_IN("a.last_sign_in_at IS NULL"),
        SIGNED_IN_NOW("""
                EXISTS (SELECT 1 FROM spring_session s
                        WHERE s.principal_name = a.id::text AND s.expiry_time > :now)"""),
        PASSWORD("a.password_hash IS NOT NULL"),
        PASSKEY("EXISTS (SELECT 1 FROM passkeys p WHERE p.account_id = a.id)"),
        OIDC("a.oidc_subject IS NOT NULL");

        private final String condition;

        Filter(String condition) {
            this.condition = condition;
        }

        /** Null for a name that is no filter. */
        public static Filter of(String name) {
            return name == null || name.isEmpty() ? ALL : byCode(name);
        }

        private static Filter byCode(String name) {
            for (Filter filter : values()) {
                if (filter.name().toLowerCase(Locale.ROOT).replace('_', '-').equals(name)) {
                    return filter;
                }
            }
            return null;
        }

    }

    /** In which order. Ties go by name and then address. */
    public enum Order {

        NAME(""), LAST_SIGN_IN("a.last_sign_in_at DESC NULLS LAST, "), CREATED("a.created_at DESC, "),
        BOARDS("""
                (SELECT count(*) FROM board_members m WHERE m.account_id = a.id AND m.role = 'owner') DESC, """);

        private final String first;

        Order(String first) {
            this.first = first;
        }

        /** Null for a name that is no order. */
        public static Order of(String name) {
            if (name == null || name.isEmpty()) {
                return NAME;
            }
            for (Order order : values()) {
                if (order.name().toLowerCase(Locale.ROOT).replace('_', '-').equals(name)) {
                    return order;
                }
            }
            return null;
        }

    }

    /** The ids of one page, how many accounts match and how many there are at all. */
    public record Page(List<UUID> ids, int total, int all) {
    }

    private final JdbcClient jdbc;

    AccountSearch(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public Page find(String query, Filter filter, Order order, int offset, int limit) {
        List<String> where = new ArrayList<>();
        where.add(filter.condition);
        String needle = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);
        if (!needle.isEmpty()) {
            where.add("(strpos(lower(a.display_name), :needle) > 0 OR strpos(lower(a.email), :needle) > 0)");
        }
        String condition = String.join(" AND ", where);
        long now = System.currentTimeMillis();
        int total = this.jdbc.sql("SELECT count(*) FROM accounts a WHERE " + condition)
            .param("now", now)
            .param("needle", needle)
            .query(Integer.class)
            .single();
        int all = this.jdbc.sql("SELECT count(*) FROM accounts").query(Integer.class).single();
        List<UUID> ids = this.jdbc
            .sql("SELECT a.id FROM accounts a WHERE " + condition + " ORDER BY " + order.first
                    + "lower(a.display_name), lower(a.email), a.id LIMIT :limit OFFSET :offset")
            .param("now", now)
            .param("needle", needle)
            .param("limit", Math.clamp(limit, 1, MAX_LIMIT))
            .param("offset", Math.max(0, offset))
            .query(UUID.class)
            .list();
        return new Page(ids, total, all);
    }

}
