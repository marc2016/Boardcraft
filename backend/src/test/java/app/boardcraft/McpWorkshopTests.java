package app.boardcraft;

import java.util.List;
import java.util.Map;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** Timers, breakouts, dots, inboxes, chat and comments through the tools of assistants. */
class McpWorkshopTests extends IntegrationTest {

    @Test
    void theBoardTimerRunsAlsoWhenNobodyHasTheBoardOpen() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        Assistant claude = assistant(personalToken(ada, "write"));
        List<String> tools = claude.rpc("tools/list", Map.of()).read("$.result.tools[*].name");
        assertThat(tools).contains("control_timer", "read_people", "run_breakout", "place_dots", "count_dots",
                "open_inbox", "read_chat", "send_chat_message", "read_comments", "add_comment")
            .doesNotContain("bring_people");

        Assistant.Answer started = claude.call("control_timer",
                Map.of("boardId", board, "action", "start", "seconds", 300));
        assertThat(started.failed()).as(started.result()).isFalse();
        // Somebody who opens the board now sees it count down.
        Socket tab = ada.socket(board);
        String init = tab.next("init");
        assertThat(JsonPath.<Object>read(init, "$.timer")).isNotNull();

        Assistant.Answer second = claude.call("control_timer",
                Map.of("boardId", board, "action", "start", "seconds", 60));
        assertThat(second.failed()).isTrue();
        assertThat(second.result()).contains("already");

        assertThat(claude.call("control_timer", Map.of("boardId", board, "action", "pause")).failed()).isFalse();
        assertThat(tab.next("timer")).contains("timer");
        assertThat(claude.call("control_timer", Map.of("boardId", board, "action", "resume")).failed()).isFalse();
        assertThat(claude.call("control_timer", Map.of("boardId", board, "action", "add_minute")).failed()).isFalse();
        assertThat(claude.call("control_timer", Map.of("boardId", board, "action", "stop")).failed()).isFalse();
        Assistant.Answer none = claude.call("control_timer", Map.of("boardId", board, "action", "stop"));
        assertThat(none.failed()).isTrue();
        assertThat(none.result()).contains("no board timer");

        // A timer element runs for the time set on it.
        String created = claude.call("create_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("type", "timer", "seconds", 120)))).result();
        String element = JsonPath.read(created, "$.created[0].id");
        assertThat(claude.call("control_timer", Map.of("boardId", board, "action", "start", "element", element))
            .failed()).isFalse();
        assertThat(tab.next("elementTimer")).contains(element);
        assertThat(claude.call("control_timer", Map.of("boardId", board, "action", "reset", "element", element))
            .failed()).isFalse();

        assertThat(assistant(personalToken(ada, "read"))
            .call("control_timer", Map.of("boardId", board, "action", "start", "seconds", 60))
            .failed()).isTrue();
    }

    @Test
    void aBreakoutIsShuffledStartedAndEnded() {
        Browser ada = signedIn("ada@example.com");
        Browser bob = signedIn("bob@example.com");
        String board = createBoard(ada, "Workshop");
        assertThat(ada.post("/api/boards/" + board + "/members", Map.of("email", "bob@example.com", "role", "editor"))
            .status()).isEqualTo(201);
        Assistant claude = assistant(personalToken(ada, "write"));
        String rooms = claude.call("create_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("type", "room", "label", "Room 1"), Map.of("type", "room", "label", "Room 2"))))
            .result();
        assertThat(JsonPath.<List<String>>read(rooms, "$.created[*].type")).containsExactly("room", "room");

        // Nobody is on the board: there is nobody to shuffle, and nothing to start.
        Assistant.Answer empty = claude.call("run_breakout", Map.of("boardId", board, "action", "start"));
        assertThat(empty.failed()).isTrue();
        assertThat(empty.result()).contains("Nobody is assigned");

        Socket tab = bob.socket(board);
        tab.next("init");
        String people = claude.call("read_people", Map.of("boardId", board)).result();
        assertThat(JsonPath.<List<String>>read(people, "$.people[*].role")).containsExactly("editor");

        String shuffled = claude.call("run_breakout", Map.of("boardId", board, "action", "shuffle")).result();
        assertThat(JsonPath.<Integer>read(shuffled, "$.people")).isEqualTo(1);
        assertThat(tab.next("breakout")).contains("assigning");
        String started = claude.call("run_breakout", Map.of("boardId", board, "action", "start", "minutes", 5))
            .result();
        assertThat(JsonPath.<String>read(started, "$.state.breakout.state")).isEqualTo("running");
        assertThat(tab.next("timer")).contains("timer");
        assertThat(claude.call("run_breakout", Map.of("boardId", board, "action", "start")).failed()).isTrue();
        assertThat(JsonPath.<List<String>>read(claude.call("read_people", Map.of("boardId", board)).result(),
                "$.people[*].room"))
            .hasSize(1);

        assertThat(claude.call("run_breakout", Map.of("boardId", board, "action", "end")).failed()).isFalse();
        String after = claude.call("read_people", Map.of("boardId", board)).result();
        assertThat(JsonPath.<Object>read(after, "$.workshop.breakout")).isNull();
        assertThat(JsonPath.<Object>read(after, "$.workshop.timer")).isNull();
        assertThat(claude.call("run_breakout", Map.of("boardId", board, "action", "start", "minutes", 7)).failed())
            .isTrue();
    }

    @Test
    void dotsArePlacedAndCounted() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Vote");
        Assistant claude = assistant(personalToken(ada, "write"));
        String created = claude.call("create_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("type", "note", "text", "Idea A"), Map.of("type", "note", "text", "Idea B"),
                        Map.of("type", "dotpool", "named", true, "colors", List.of("blue", "red")),
                        Map.of("type", "dotpool"))))
            .result();
        List<String> ids = JsonPath.read(created, "$.created[*].id");

        String placed = claude.call("place_dots", Map.of("boardId", board, "pool", ids.get(2), "color", "red", "on",
                List.of(ids.get(1), ids.get(1), ids.get(0)))).result();
        assertThat(JsonPath.<List<String>>read(placed, "$.placed[*].type")).containsExactly("dot", "dot", "dot");
        assertThat(JsonPath.<List<String>>read(placed, "$.placed[*].name")).hasSize(3);
        // A pool without names keeps its dots anonymous.
        String anonymous = claude.call("place_dots", Map.of("boardId", board, "pool", ids.get(3), "on",
                List.of(ids.get(1)), "at", List.of(Map.of("x", 9000, "y", 9000)))).result();
        assertThat(JsonPath.<List<String>>read(anonymous, "$.placed[*].name")).isEmpty();

        String counted = assistant(personalToken(ada, "read")).call("count_dots", Map.of("boardId", board)).result();
        assertThat(JsonPath.<List<String>>read(counted, "$.elements[*].text")).containsExactly("Idea B", "Idea A");
        assertThat(JsonPath.<List<Integer>>read(counted, "$.elements[*].dots")).containsExactly(3, 1);
        assertThat(JsonPath.<Integer>read(counted, "$.elements[0].byColor.red")).isEqualTo(2);
        assertThat(JsonPath.<Integer>read(counted, "$.onNothing.dots")).isEqualTo(1);

        Assistant.Answer wrong = claude.call("place_dots",
                Map.of("boardId", board, "pool", ids.get(3), "color", "red", "on", List.of(ids.get(0))));
        assertThat(wrong.failed()).isTrue();
        assertThat(wrong.result()).contains("no red dots");
    }

    @Test
    void inboxesChatAndComments() {
        Browser ada = signedIn("ada@example.com");
        Browser bob = signedIn("bob@example.com");
        String board = createBoard(ada, "Workshop");
        assertThat(ada.post("/api/boards/" + board + "/members", Map.of("email", "bob@example.com", "role", "viewer"))
            .status()).isEqualTo(201);
        Assistant claude = assistant(personalToken(ada, "write"));
        Assistant viewer = assistant(personalToken(bob, "write"));
        String created = claude.call("create_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("type", "inbox"), Map.of("type", "note", "text", "Idea"),
                        Map.of("type", "line", "from", Map.of("x", 0, "y", 900), "to", Map.of("x", 90, "y", 900)))))
            .result();
        List<String> ids = JsonPath.read(created, "$.created[*].id");

        String opened = claude.call("open_inbox", Map.of("boardId", board, "element", ids.get(0), "minutes", 30))
            .result();
        // The link of the inbox is not told to a model.
        assertThat(opened).contains("opened").doesNotContain("http").doesNotContain("token");
        assertThat(JsonPath.<List<String>>read(claude.call("read_people", Map.of("boardId", board)).result(),
                "$.workshop.openInboxes"))
            .containsExactly(ids.get(0));
        assertThat(claude.call("open_inbox", Map.of("boardId", board, "element", ids.get(0), "close", true)).result())
            .contains("closed");
        assertThat(claude.call("open_inbox", Map.of("boardId", board, "element", ids.get(1))).failed()).isTrue();
        assertThat(viewer.call("open_inbox", Map.of("boardId", board, "element", ids.get(0))).failed()).isTrue();

        assertThat(claude.call("send_chat_message", Map.of("boardId", board, "text", "Back at three.")).failed())
            .isFalse();
        // A viewer's assistant reads the chat and writes nothing.
        assertThat(viewer.call("send_chat_message", Map.of("boardId", board, "text", "Hello")).failed()).isTrue();
        String chat = viewer.call("read_chat", Map.of("boardId", board)).result();
        assertThat(JsonPath.<List<String>>read(chat, "$.messages[*].text")).containsExactly("Back at three.");
        assertThat(JsonPath.<List<String>>read(chat, "$.messages[*].name")).hasSize(1);

        assertThat(claude.call("add_comment", Map.of("boardId", board, "element", ids.get(1), "text", "Who owns this?"))
            .failed()).isFalse();
        Assistant.Answer onLine = claude.call("add_comment",
                Map.of("boardId", board, "element", ids.get(2), "text", "No"));
        assertThat(onLine.failed()).isTrue();
        assertThat(viewer.call("add_comment", Map.of("boardId", board, "element", ids.get(1), "text", "Me")).failed())
            .isTrue();
        String comments = viewer.call("read_comments", Map.of("boardId", board)).result();
        assertThat(JsonPath.<List<String>>read(comments, "$.comments[*].text")).containsExactly("Who owns this?");
        assertThat(JsonPath.<List<String>>read(comments, "$.comments[*].elementText")).containsExactly("Idea");
        // Ten messages in ten seconds are the limit of the chat, also for an assistant.
        boolean refused = false;
        for (int i = 0; i < 12 && !refused; i++) {
            refused = claude.call("send_chat_message", Map.of("boardId", board, "text", "Message " + i)).failed();
        }
        assertThat(refused).isTrue();
    }

    private String personalToken(Browser browser, String access) {
        Browser.Response created = browser.post("/api/account/assistants/tokens",
                Map.of("name", "Claude " + access, "access", access, "days", 90));
        assertThat(created.status()).as(created.body()).isEqualTo(201);
        return created.read("$.token");
    }

}
