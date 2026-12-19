package app.boardcraft;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

/** Creating boards and copying elements between boards through the tools of assistants. */
class McpAcrossBoardsTests extends IntegrationTest {

    @Test
    void aBoardIsCreatedAndATableIsCopiedWithItsNotes() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Plans");
        Assistant claude = assistant(personalToken(ada, "write"));
        String table = JsonPath.read(claude.call("create_table", Map.of("boardId", board, "columns",
                List.of("Now", "Later"), "cells",
                List.of(Map.of("column", "Now", "notes", List.of(Map.of("text", "Ship"))),
                        Map.of("column", "Later", "notes", List.of(Map.of("text", "Polish"))))))
            .result(), "$.table");
        String loose = JsonPath.read(claude.call("create_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("type", "note", "text", "Loose")))).result(), "$.created[0].id");
        claude.call("lock_elements", Map.of("boardId", board, "ids", List.of(loose), "locked", true));

        String created = claude.call("create_board", Map.of("name", "Launch")).result();
        String launch = JsonPath.read(created, "$.created.id");
        assertThat(JsonPath.<String>read(created, "$.created.name")).isEqualTo("Launch");
        assertThat(JsonPath.<List<String>>read(claude.call("list_boards", Map.of("search", "laun")).result(),
                "$.boards[*].name")).containsExactly("Launch");

        String copied = claude
            .call("copy_elements_to_board", Map.of("fromBoard", board, "toBoard", launch, "ids", List.of(table, loose)))
            .result();

        assertThat(JsonPath.<String>read(copied, "$.board.name")).isEqualTo("Launch");
        String there = claude.call("read_board", Map.of("boardId", launch)).result();
        assertThat(JsonPath.<List<String>>read(there, "$.elements[?(@.type == 'note')].text"))
            .containsExactlyInAnyOrder("Ship", "Polish", "Loose");
        // The notes sit in the cells of the copied table, under new ids, and nothing is locked.
        String tableThere = JsonPath.<List<String>>read(there, "$.elements[?(@.type == 'table')].id").getFirst();
        assertThat(tableThere).isNotEqualTo(table);
        assertThat(JsonPath.<List<String>>read(there, "$.elements[?(@.text == 'Ship')].cell.table"))
            .containsExactly(tableThere);
        assertThat(there).doesNotContain("\"locked\"");
        // The board they came from is as it was.
        String here = claude.call("read_board", Map.of("boardId", board)).result();
        assertThat(JsonPath.<Integer>read(here, "$.elementCount"))
            .isEqualTo(JsonPath.<Integer>read(there, "$.elementCount"));
        assertThat(JsonPath.<List<Boolean>>read(here, "$.elements[?(@.text == 'Loose')].locked")).containsExactly(true);

        // A second copy lies beside the first, not on it.
        claude.call("copy_elements_to_board", Map.of("fromBoard", board, "toBoard", launch, "ids", List.of(loose)));
        List<Integer> xs = JsonPath.read(claude.call("read_board", Map.of("boardId", launch)).result(),
                "$.elements[?(@.text == 'Loose')].x");
        assertThat(xs).hasSize(2).doesNotHaveDuplicates();
    }

    @Test
    void copyingNeedsTheRightToEditTheTargetAndToSeeTheSource() {
        Browser ada = signedIn("ada@example.com");
        Browser bob = signedIn("bob@example.com");
        String adas = createBoard(ada, "Ada's");
        String shared = createBoard(ada, "Shared");
        assertThat(ada.post("/api/boards/" + shared + "/members", Map.of("email", "bob@example.com", "role", "viewer"))
            .status()).isEqualTo(201);
        String bobs = createBoard(bob, "Bob's");
        Assistant forAda = assistant(personalToken(ada, "write"));
        String note = JsonPath.read(forAda.call("create_elements", Map.of("boardId", shared, "elements",
                List.of(Map.of("type", "note", "text", "Shared note")))).result(), "$.created[0].id");
        String secret = JsonPath.read(forAda.call("create_elements", Map.of("boardId", adas, "elements",
                List.of(Map.of("type", "note", "text", "Secret")))).result(), "$.created[0].id");
        Assistant forBob = assistant(personalToken(bob, "write"));

        // A viewer copies out of a board, but not into it.
        assertThat(forBob.call("copy_elements_to_board", Map.of("fromBoard", shared, "toBoard", bobs, "ids", List.of(note)))
            .failed()).isFalse();
        assertThat(forBob.call("copy_elements_to_board", Map.of("fromBoard", bobs, "toBoard", shared, "ids", List.of()))
            .failed()).isTrue();
        // A board the person cannot see is not a source.
        assertThat(forBob.call("copy_elements_to_board", Map.of("fromBoard", adas, "toBoard", bobs, "ids", List.of(secret)))
            .failed()).isTrue();
        // A connection that only reads creates and copies nothing.
        Assistant reader = assistant(personalToken(ada, "read"));
        assertThat(reader.call("create_board", Map.of("name", "No")).failed()).isTrue();
        assertThat(reader.call("copy_elements_to_board", Map.of("fromBoard", shared, "toBoard", adas, "ids", List.of(note)))
            .failed()).isTrue();
        assertThat(JsonPath.<Integer>read(forAda.call("read_board", Map.of("boardId", shared)).result(), "$.elementCount"))
            .isEqualTo(1);
    }

    private String personalToken(Browser browser, String access) {
        Browser.Response created = browser.post("/api/account/assistants/tokens",
                Map.of("name", "Claude " + access, "access", access, "days", 90));
        assertThat(created.status()).as(created.body()).isEqualTo(201);
        return created.read("$.token");
    }
}
