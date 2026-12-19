package app.boardcraft;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.util.List;
import java.util.Map;

import com.jayway.jsonpath.JsonPath;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** The special elements, mind maps, tables and to-do lists through the tools of assistants. */
class McpElementKindsTests extends IntegrationTest {

    @Test
    void specialElementsAreCreatedWithTheDefaultsOfTheApp() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        Assistant claude = assistant(personalToken(ada, "write"));

        String icons = claude.call("search_icons", Map.of("query", "rocket")).result();
        List<String> names = JsonPath.read(icons, "$.icons");
        assertThat(names).contains("rocket");

        String created = claude.call("create_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("type", "icon", "icon", "rocket", "color", "blue"), Map.of("type", "emoji", "emoji", "🚀"),
                        Map.of("type", "timer", "label", "Break", "seconds", 300), Map.of("type", "parking"),
                        Map.of("type", "pad", "color", "pink"), Map.of("type", "dotpool", "named", true),
                        Map.of("type", "mood"), Map.of("type", "inbox", "label", "Questions"),
                        Map.of("type", "todo", "title", "Next", "entries", List.of("Book a room", "Invite")),
                        Map.of("type", "video", "url", "https://www.youtube.com/watch?v=dQw4w9WgXcQ"))))
            .result();
        assertThat(JsonPath.<List<String>>read(created, "$.created[*].type")).containsExactly("icon", "emoji", "timer",
                "parking", "pad", "dotpool", "mood", "inbox", "todo", "video");
        assertThat(JsonPath.<List<String>>read(created, "$.created[?(@.type == 'timer')].label"))
            .containsExactly("Break");
        assertThat(JsonPath.<List<Integer>>read(created, "$.created[?(@.type == 'timer')].seconds"))
            .containsExactly(300);
        assertThat(JsonPath.<List<String>>read(created, "$.created[?(@.type == 'todo')].entries[*].text"))
            .containsExactly("Book a room", "Invite");

        // A field of another kind and an icon that does not exist are refused with what would work.
        Assistant.Answer unknown = claude.call("create_elements",
                Map.of("boardId", board, "elements", List.of(Map.of("type", "icon", "icon", "no-such-icon"))));
        assertThat(unknown.failed()).isTrue();
        String timer = JsonPath.<List<String>>read(created, "$.created[?(@.type == 'timer')].id").getFirst();
        Assistant.Answer wrong = claude.call("update_elements",
                Map.of("boardId", board, "elements", List.of(Map.of("id", timer, "emoji", "🚀"))));
        assertThat(wrong.failed()).isTrue();
        assertThat(wrong.result()).contains("has no emoji");
        String changed = claude
            .call("update_elements",
                    Map.of("boardId", board, "elements", List.of(Map.of("id", timer, "label", "Lunch", "seconds", 600))))
            .result();
        assertThat(JsonPath.<List<String>>read(changed, "$.updated[*].label")).containsExactly("Lunch");
    }

    @Test
    void toDoListsAreChangedEntryByEntry() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        Assistant claude = assistant(personalToken(ada, "write"));
        String created = claude.call("create_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("type", "todo", "title", "Next", "entries", List.of("Book a room", "Invite")))))
            .result();
        String list = JsonPath.read(created, "$.created[0].id");
        List<String> entries = JsonPath.read(created, "$.created[0].entries[*].id");

        Assistant.Answer changed = claude.call("change_todo_list",
                Map.of("boardId", board, "list", list, "ops",
                        List.of(Map.of("op", "tick", "entry", entries.get(0)),
                                Map.of("op", "write", "entry", entries.get(1), "text", "Invite everybody"),
                                Map.of("op", "add", "text", "Order lunch"))));
        assertThat(changed.failed()).as(changed.result()).isFalse();
        String read = claude.call("read_board", Map.of("boardId", board)).result();
        assertThat(JsonPath.<List<String>>read(read, "$.elements[0].entries[*].text")).containsExactly("Book a room",
                "Invite everybody", "Order lunch");
        assertThat(JsonPath.<List<Boolean>>read(read, "$.elements[0].entries[*].done")).containsExactly(true, false,
                false);

        // On a locked list entries are ticked, but not written.
        claude.call("lock_elements", Map.of("boardId", board, "ids", List.of(list), "locked", true));
        assertThat(claude
            .call("change_todo_list",
                    Map.of("boardId", board, "list", list, "ops",
                            List.of(Map.of("op", "tick", "entry", entries.get(1)))))
            .failed()).isFalse();
        Assistant.Answer refused = claude.call("change_todo_list", Map.of("boardId", board, "list", list, "ops",
                List.of(Map.of("op", "write", "entry", entries.get(1), "text", "No"))));
        assertThat(refused.failed()).isTrue();
        assertThat(refused.result()).contains("locked");
    }

    @Test
    void mindMapsAreBuiltFromATreeAndGrow() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        Assistant claude = assistant(personalToken(ada, "write"));

        String created = claude
            .call("create_mind_map", Map.of("boardId", board, "centre",
                    Map.of("text", "Launch", "children",
                            List.of(Map.of("text", "Marketing", "children",
                                    List.of(Map.of("text", "Newsletter"), Map.of("text", "Video", "mark", "rocket"))),
                                    Map.of("text", "Product"), Map.of("text", "Support")))))
            .result();
        List<String> texts = JsonPath.read(created, "$.created[*].text");
        assertThat(texts).containsExactlyInAnyOrder("Launch", "Marketing", "Newsletter", "Video", "Product", "Support");
        String centre = JsonPath.read(created, "$.centre");
        String read = claude.call("read_board", Map.of("boardId", board)).result();
        assertThat(JsonPath.<List<String>>read(read, "$.elements[*].type")).containsOnly("topic");
        // No two topics lie on top of each other.
        List<Map<String, Object>> topics = JsonPath.read(read, "$.elements[*]");
        for (Map<String, Object> one : topics) {
            for (Map<String, Object> other : topics) {
                if (one != other) {
                    assertThat(overlap(one, other)).as("%s and %s", one.get("text"), other.get("text")).isFalse();
                }
            }
        }
        String marketing = JsonPath
            .<List<String>>read(read, "$.elements[?(@.text == 'Marketing')].id")
            .getFirst();

        String added = claude
            .call("add_topics",
                    Map.of("boardId", board, "parent", marketing, "topics",
                            List.of(Map.of("text", "Podcast"), Map.of("text", "Fair"))))
            .result();
        assertThat(JsonPath.<List<String>>read(added, "$.created[*].text")).containsExactlyInAnyOrder("Podcast",
                "Fair");
        assertThat(claude
            .call("add_topics", Map.of("boardId", board, "parent", centre, "topics", List.of(Map.of("text", "Sales"))))
            .failed()).isFalse();
        String after = claude.call("read_board", Map.of("boardId", board)).result();
        assertThat(JsonPath.<List<String>>read(after, "$.elements[*].id")).hasSize(9);

        Assistant.Answer bad = claude.call("create_mind_map",
                Map.of("boardId", board, "centre", Map.of("text", "X", "children", List.of(Map.of("text", "Y", "mark", "nothing-like-this")))));
        assertThat(bad.failed()).isTrue();
        assertThat(bad.result()).contains("search_icons");
    }

    @Test
    void tablesTakeNewAndExistingNotes() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Retro");
        Assistant claude = assistant(personalToken(ada, "write"));
        String notes = claude.call("create_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("type", "note", "text", "Slow builds"), Map.of("type", "note", "text", "Pairing")))).result();
        List<String> ids = JsonPath.read(notes, "$.created[*].id");

        String created = claude.call("create_table", Map.of("boardId", board, "columns", List.of("Good", "Bad", "Ideas"),
                "cells", List.of(Map.of("column", "Ideas", "notes", List.of(Map.of("text", "Faster CI"))))))
            .result();
        String table = JsonPath.read(created, "$.table");
        assertThat(JsonPath.<List<String>>read(created, "$.created[*].type")).containsExactlyInAnyOrder("table",
                "note");

        Assistant.Answer sorted = claude.call("sort_into_table",
                Map.of("boardId", board, "table", table, "notes",
                        List.of(Map.of("id", ids.get(0), "column", "Bad"), Map.of("id", ids.get(1), "column", "1"))));
        assertThat(sorted.failed()).as(sorted.result()).isFalse();
        String read = claude.call("read_board", Map.of("boardId", board, "types", List.of("note"))).result();
        assertThat(JsonPath.<List<String>>read(read, "$.elements[?(@.cell)].text")).containsExactlyInAnyOrder(
                "Slow builds", "Pairing", "Faster CI");

        Assistant.Answer changed = claude.call("change_table",
                Map.of("boardId", board, "table", table, "rename", List.of(Map.of("column", "Bad", "name", "To improve")),
                        "addColumns", List.of("Actions"), "remove", List.of(Map.of("column", "Ideas"))));
        assertThat(changed.failed()).as(changed.result()).isFalse();
        String tables = claude.call("read_board", Map.of("boardId", board, "types", List.of("table"))).result();
        assertThat(JsonPath.<List<String>>read(tables, "$.elements[0].columns[*].name")).containsExactly("Good",
                "To improve", "Actions");
        // The note of the removed column stays on the board, outside the table.
        String left = claude.call("read_board", Map.of("boardId", board, "types", List.of("note"))).result();
        assertThat(JsonPath.<List<String>>read(left, "$.elements[*].text")).contains("Faster CI");
        assertThat(JsonPath.<List<String>>read(left, "$.elements[?(@.cell)].text")).containsExactlyInAnyOrder(
                "Slow builds", "Pairing");

        Assistant.Answer none = claude.call("sort_into_table", Map.of("boardId", board, "table", table, "notes",
                List.of(Map.of("id", ids.get(0), "column", "Nowhere"))));
        assertThat(none.failed()).isTrue();
        assertThat(none.result()).contains("has no column");
    }

    @Test
    void imagesAreFetchedFromAnAddress() throws IOException {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Pictures");
        Assistant claude = assistant(personalToken(ada, "write"));
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        byte[] png = Images.png(400, 200);
        server.createContext("/logo.png", (exchange) -> {
            exchange.sendResponseHeaders(200, png.length);
            exchange.getResponseBody().write(png);
            exchange.close();
        });
        server.createContext("/moved", (exchange) -> {
            exchange.getResponseHeaders().add("Location", "/logo.png");
            exchange.sendResponseHeaders(302, -1);
            exchange.close();
        });
        server.createContext("/page", (exchange) -> {
            byte[] page = "<html>no image</html>".getBytes();
            exchange.sendResponseHeaders(200, page.length);
            exchange.getResponseBody().write(page);
            exchange.close();
        });
        server.start();
        try {
            String base = "http://127.0.0.1:" + server.getAddress().getPort();
            String created = claude
                .call("create_elements",
                        Map.of("boardId", board, "elements", List.of(Map.of("type", "image", "url", base + "/moved"))))
                .result();
            assertThat(JsonPath.<List<String>>read(created, "$.created[*].type")).containsExactly("image");
            assertThat(JsonPath.<List<Number>>read(created, "$.created[*].w").getFirst().doubleValue())
                .isEqualTo(2 * JsonPath.<List<Number>>read(created, "$.created[*].h").getFirst().doubleValue());

            Assistant.Answer page = claude.call("create_elements",
                    Map.of("boardId", board, "elements", List.of(Map.of("type", "image", "url", base + "/page"))));
            assertThat(page.failed()).isTrue();
            assertThat(page.result()).contains("does not hold");
            Assistant.Answer many = claude.call("create_elements", Map.of("boardId", board, "elements",
                    List.of(Map.of("type", "image", "url", base + "/logo.png"),
                            Map.of("type", "image", "url", base + "/logo.png"),
                            Map.of("type", "image", "url", base + "/logo.png"),
                            Map.of("type", "image", "url", base + "/logo.png"),
                            Map.of("type", "image", "url", base + "/logo.png"),
                            Map.of("type", "image", "url", base + "/logo.png"))));
            assertThat(many.failed()).isTrue();
            assertThat(many.result()).contains("At most 5 images");
        }
        finally {
            server.stop(0);
        }
    }

    private static boolean overlap(Map<String, Object> one, Map<String, Object> other) {
        double ax = ((Number) one.get("x")).doubleValue();
        double ay = ((Number) one.get("y")).doubleValue();
        double aw = ((Number) one.get("w")).doubleValue();
        double ah = ((Number) one.get("h")).doubleValue();
        double bx = ((Number) other.get("x")).doubleValue();
        double by = ((Number) other.get("y")).doubleValue();
        double bw = ((Number) other.get("w")).doubleValue();
        double bh = ((Number) other.get("h")).doubleValue();
        return ax < bx + bw && bx < ax + aw && ay < by + bh && by < ay + ah;
    }

    private String personalToken(Browser browser, String access) {
        Browser.Response created = browser.post("/api/account/assistants/tokens",
                Map.of("name", "Claude", "access", access, "days", 90));
        assertThat(created.status()).as(created.body()).isEqualTo(201);
        return created.read("$.token");
    }

}
