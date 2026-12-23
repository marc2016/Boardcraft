package app.boardcraft;

import java.util.List;
import java.util.Map;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** Polls made and read through the tools of assistants (#403). */
class McpPollTests extends IntegrationTest {

    @Test
    void aPollIsCreatedAndItsResultRead() {
        Browser ada = signedIn("ada@example.com");
        Browser bob = signedIn("bob@example.com");
        String board = createBoard(ada, "Retro");
        assertThat(ada.post("/api/boards/" + board + "/members", Map.of("email", "bob@example.com", "role", "editor"))
            .status()).isEqualTo(201);
        Assistant claude = assistant(personalToken(ada, "write"));

        Assistant.Answer created = claude.call("create_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("type", "poll", "question", "Lunch?", "options", List.of("Pizza", "Sushi", "Salad")),
                        Map.of("type", "poll", "question", "Who joins?", "options", List.of("Me", "Not me"),
                                "named", true))));
        assertThat(created.failed()).as(created.result()).isFalse();
        List<String> polls = JsonPath.read(created.result(), "$.created[*].id");
        String lunch = polls.get(0);
        String joins = polls.get(1);

        String read = claude.call("read_board", Map.of("boardId", board)).result();
        String at = "$.elements[?(@.id == '%s')]";
        List<String> options = JsonPath.read(read, at.formatted(lunch) + ".options[*].id");
        List<String> joinOptions = JsonPath.read(read, at.formatted(joins) + ".options[*].id");

        Socket adasTab = ada.socket(board);
        adasTab.next("init");
        Socket bobsTab = bob.socket(board);
        bobsTab.next("init");
        adasTab.send("poll", Map.of("element", lunch, "op", Map.of("op", "set", "choices", List.of(options.get(1)))));
        adasTab.next("elements");
        bobsTab.send("poll", Map.of("element", lunch, "op", Map.of("op", "set", "choices", List.of(options.get(1)))));
        adasTab.next("elements");
        bobsTab.send("poll", Map.of("element", joins, "op", Map.of("op", "set", "choices",
                List.of(joinOptions.get(0)))));
        adasTab.next("elements");

        read = claude.call("read_board", Map.of("boardId", board)).result();
        assertThat(JsonPath.<List<String>>read(read, at.formatted(lunch) + ".question")).containsExactly("Lunch?");
        assertThat(JsonPath.<List<Integer>>read(read, at.formatted(lunch) + ".voters")).containsExactly(2);
        assertThat(JsonPath.<List<Integer>>read(read, at.formatted(lunch) + ".options[*].votes")).containsExactly(0, 2,
                0);
        // An anonymous poll names nobody; a named one shows its names on the board anyway.
        assertThat(JsonPath.<List<Object>>read(read, at.formatted(lunch) + ".options[*].people")).isEmpty();
        assertThat(JsonPath.<List<List<String>>>read(read, at.formatted(joins) + ".options[0].people").getFirst())
            .hasSize(1);

        // A hidden result stays hidden: how many voted, not for what.
        Assistant.Answer hidden = claude.call("update_elements",
                Map.of("boardId", board, "elements", List.of(Map.of("id", lunch, "hidden", true))));
        assertThat(hidden.failed()).as(hidden.result()).isFalse();
        read = claude.call("read_board", Map.of("boardId", board)).result();
        assertThat(JsonPath.<List<Integer>>read(read, at.formatted(lunch) + ".voters")).containsExactly(2);
        assertThat(JsonPath.<List<Object>>read(read, at.formatted(lunch) + ".options[*].votes")).isEmpty();

        // New answers keep the votes of the answers that stay.
        Assistant.Answer more = claude.call("update_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("id", lunch, "hidden", false, "options", List.of("Pizza", "Sushi", "Salad", "Soup")))));
        assertThat(more.failed()).as(more.result()).isFalse();
        read = claude.call("read_board", Map.of("boardId", board)).result();
        assertThat(JsonPath.<List<Integer>>read(read, at.formatted(lunch) + ".options[*].votes")).containsExactly(0, 2,
                0, 0);
    }

    @Test
    void aPollNeedsAQuestionAndTwoAnswers() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Retro");
        Assistant claude = assistant(personalToken(ada, "write"));
        Assistant.Answer one = claude.call("create_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("type", "poll", "question", "Lunch?", "options", List.of("Pizza")))));
        assertThat(one.failed()).isTrue();
        Assistant.Answer none = claude.call("create_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("type", "poll", "options", List.of("Pizza", "Sushi")))));
        assertThat(none.failed()).isTrue();
        assertThat(none.result()).contains("question");
    }

    private String personalToken(Browser browser, String access) {
        Browser.Response created = browser.post("/api/account/assistants/tokens",
                Map.of("name", "Claude", "access", access, "days", 90));
        assertThat(created.status()).as(created.body()).isEqualTo(201);
        return created.read("$.token");
    }
}
