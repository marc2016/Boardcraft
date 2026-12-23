package app.boardcraft;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** Rankings made through the tools of assistants (#413). */
class McpRankingTests extends IntegrationTest {

    @Test
    void aRankingIsCreatedWithItsEntriesInOrder() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        Assistant claude = assistant(personalToken(ada, "write"));

        Assistant.Answer created = claude.call("create_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("type", "ranking", "title", "What first?", "entries",
                        List.of("Login", "Dark mode", "Export"), "own", true, "top", 2))));
        assertThat(created.failed()).as(created.result()).isFalse();
        String ranking = JsonPath.read(created.result(), "$.created[0].id");

        String read = claude.call("read_board", Map.of("boardId", board)).result();
        String at = "$.elements[?(@.id == '%s')]".formatted(ranking);
        assertThat(JsonPath.<List<String>>read(read, at + ".title")).containsExactly("What first?");
        assertThat(JsonPath.<List<String>>read(read, at + ".entries[*].text")).containsExactly("Login", "Dark mode",
                "Export");
        assertThat(JsonPath.<List<Boolean>>read(read, at + ".own")).containsExactly(true);
        assertThat(JsonPath.<List<Integer>>read(read, at + ".top")).containsExactly(2);

        // Its settings change; its entries stay.
        Assistant.Answer frozen = claude.call("update_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("id", ranking, "frozen", true, "title", "Our order"))));
        assertThat(frozen.failed()).as(frozen.result()).isFalse();
        read = claude.call("read_board", Map.of("boardId", board)).result();
        assertThat(JsonPath.<List<Boolean>>read(read, at + ".frozen")).containsExactly(true);
        assertThat(JsonPath.<List<String>>read(read, at + ".title")).containsExactly("Our order");
        assertThat(JsonPath.<List<String>>read(read, at + ".entries[*].text")).hasSize(3);
    }

    @Test
    void aRankingWithoutEntriesIsLikeANewOneInTheApp() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        Assistant claude = assistant(personalToken(ada, "write"));
        String created = claude.call("create_elements",
                Map.of("boardId", board, "elements", List.of(Map.of("type", "ranking"))))
            .result();
        assertThat(JsonPath.<List<String>>read(created, "$.created[0].entries[*].text")).containsExactly("", "",
                "");
        assertThat(JsonPath.<Integer>read(created, "$.created[0].top")).isEqualTo(3);

        List<String> many = new ArrayList<>();
        for (int i = 1; i <= 51; i++) {
            many.add("Option " + i);
        }
        Assistant.Answer refused = claude.call("create_elements",
                Map.of("boardId", board, "elements", List.of(Map.of("type", "ranking", "entries", many))));
        assertThat(refused.failed()).isTrue();
        assertThat(refused.result()).contains("at most 50");
    }

    private String personalToken(Browser browser, String access) {
        Browser.Response created = browser.post("/api/account/assistants/tokens",
                Map.of("name", "Claude", "access", access, "days", 90));
        assertThat(created.status()).as(created.body()).isEqualTo(201);
        return created.read("$.token");
    }
}
