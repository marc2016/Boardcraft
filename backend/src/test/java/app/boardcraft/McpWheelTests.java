package app.boardcraft;

import java.util.List;
import java.util.Map;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** Wheels of fortune spun through the tools of assistants (#414). */
class McpWheelTests extends IntegrationTest {

    @Test
    void theServerPicksWhenAnAssistantSpins() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Standup");
        Assistant claude = assistant(personalToken(ada, "write"));
        String created = claude.call("create_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("type", "wheel", "entries", List.of("Ada", "Bob", "Grace"), "once", true))))
            .result();
        String wheel = JsonPath.read(created, "$.created[0].id");
        Socket tab = ada.socket(board);
        tab.next("init");

        Assistant.Answer spun = claude.call("spin_wheel", Map.of("boardId", board, "wheel", wheel));
        assertThat(spun.failed()).as(spun.result()).isFalse();
        String picked = JsonPath.read(spun.result(), "$.picked");
        assertThat(picked).isIn("Ada", "Bob", "Grace");
        // Everybody on the board sees the same spin.
        assertThat(tab.next("elements").toString()).contains("\"spin\"");
        String read = claude.call("read_board", Map.of("boardId", board)).result();
        assertThat(JsonPath.<String>read(read, "$.elements[0].lastPick")).isEqualTo(picked);

        // While it turns, it is not spun again.
        Assistant.Answer again = claude.call("spin_wheel", Map.of("boardId", board, "wheel", wheel));
        assertThat(again.failed()).isTrue();
        assertThat(again.result()).contains("still turning");

        Assistant.Answer over = claude.call("spin_wheel", Map.of("boardId", board, "wheel", wheel, "startOver", true));
        assertThat(over.failed()).as(over.result()).isFalse();
        assertThat(JsonPath.<String>read(over.result(), "$.wheel")).isEqualTo("reset");

        // Only wheels spin.
        String note = JsonPath.read(claude.call("create_elements",
                Map.of("boardId", board, "elements", List.of(Map.of("type", "note", "text", "Hi")))).result(),
                "$.created[0].id");
        Assistant.Answer wrong = claude.call("spin_wheel", Map.of("boardId", board, "wheel", note));
        assertThat(wrong.failed()).isTrue();
        assertThat(wrong.result()).contains("no wheel");
    }

    @Test
    void aReadOnlyTokenDoesNotSpin() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Standup");
        String created = assistant(personalToken(ada, "write")).call("create_elements", Map.of("boardId", board,
                "elements", List.of(Map.of("type", "wheel", "entries", List.of("Ada", "Bob"))))).result();
        String wheel = JsonPath.read(created, "$.created[0].id");
        Assistant.Answer refused = assistant(personalToken(ada, "read")).call("spin_wheel",
                Map.of("boardId", board, "wheel", wheel));
        assertThat(refused.failed()).isTrue();
    }

    private String personalToken(Browser browser, String access) {
        Browser.Response created = browser.post("/api/account/assistants/tokens",
                Map.of("name", "Claude", "access", access, "days", 90));
        assertThat(created.status()).as(created.body()).isEqualTo(201);
        return created.read("$.token");
    }
}
