package app.boardcraft;

import java.util.List;
import java.util.Map;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** Timelines made and filled through the tools of assistants (#402). */
class McpTimelineTests extends IntegrationTest {

    private static final String AT = "$.elements[?(@.id == '%s')]";

    @Test
    void aTimelineIsCreatedWithMilestonesPhasesAndNotes() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Roadmap");
        Assistant claude = assistant(personalToken(ada, "write"));

        Assistant.Answer created = claude.call("create_timeline", Map.of("boardId", board, "start", "2027-01-01",
                "end", "2027-06-30", "milestones", List.of(Map.of("title", "Launch", "date", "2027-04-01")),
                "phases", List.of(Map.of("title", "Build", "from", "2027-01-10", "to", "2027-03-20"),
                        Map.of("title", "Test", "from", "2027-03-01", "to", "2027-04-15")),
                "notes", List.of(Map.of("text", "Hire a designer", "date", "2027-02-01"),
                        Map.of("text", "Book the venue", "date", "2027-02-01"))));
        assertThat(created.failed()).as(created.result()).isFalse();
        String timeline = JsonPath.read(created.result(), "$.timeline");

        String read = claude.call("read_board", Map.of("boardId", board)).result();
        // Half a year is shown by week, the finest scale for it; the overlapping phases take two lanes.
        assertThat(JsonPath.<List<String>>read(read, AT.formatted(timeline) + ".scale")).containsExactly("week");
        assertThat(JsonPath.<List<Integer>>read(read, AT.formatted(timeline) + ".phases[*].lane")).containsExactly(0,
                1);
        assertThat(JsonPath.<List<String>>read(read, AT.formatted(timeline) + ".milestones[*].title"))
            .containsExactly("Launch");
        assertThat(JsonPath.<List<String>>read(read, "$.elements[?(@.type == 'note')].dated.date"))
            .containsExactly("2027-02-01", "2027-02-01");
        // Notes at one date rest on each other, below the timeline's axis and inside it.
        List<Number> ys = JsonPath.read(read, "$.elements[?(@.type == 'note')].y");
        assertThat(ys.get(0).doubleValue()).isNotEqualTo(ys.get(1).doubleValue());
        double top = JsonPath.<List<Number>>read(read, AT.formatted(timeline) + ".y").getFirst().doubleValue();
        double bottom = top + JsonPath.<List<Number>>read(read, AT.formatted(timeline) + ".h").getFirst().doubleValue();
        assertThat(ys).allSatisfy((y) -> assertThat(y.doubleValue()).isBetween(top, bottom));
    }

    @Test
    void notesArePutOnAndTheTimelineChanges() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Roadmap");
        Assistant claude = assistant(personalToken(ada, "write"));
        Assistant.Answer made = claude.call("create_timeline",
                Map.of("boardId", board, "start", "2027-03-01", "end", "2027-03-31"));
        assertThat(made.failed()).as(made.result()).isFalse();
        String timeline = JsonPath.read(made.result(), "$.timeline");
        String note = JsonPath.read(claude.call("create_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("type", "note", "text", "Kick-off", "x", 3000, "y", 3000)))).result(), "$.created[0].id");

        Assistant.Answer put = claude.call("put_on_timeline", Map.of("boardId", board, "timeline", timeline, "notes",
                List.of(Map.of("id", note, "date", "2027-03-02"), Map.of("text", "Retro", "date", "2027-03-30"))));
        assertThat(put.failed()).as(put.result()).isFalse();
        assertThat(JsonPath.<List<String>>read(put.result(), "$.put[*].type")).containsOnly("note").hasSize(2);
        String read = claude.call("read_board", Map.of("boardId", board)).result();
        assertThat(JsonPath.<List<String>>read(read, AT.formatted(note) + ".dated.timeline")).containsExactly(timeline);
        assertThat(JsonPath.<List<Number>>read(read, AT.formatted(note) + ".x").getFirst().doubleValue())
            .isLessThan(3000);
        // A month by day; a date outside is refused.
        assertThat(JsonPath.<List<String>>read(read, AT.formatted(timeline) + ".scale")).containsExactly("day");
        Assistant.Answer outside = claude.call("put_on_timeline", Map.of("boardId", board, "timeline", timeline,
                "notes", List.of(Map.of("text", "Later", "date", "2027-05-01"))));
        assertThat(outside.failed()).isTrue();
        assertThat(outside.result()).contains("outside the timeline");

        // A longer range keeps no scale that is too fine; milestones come and go by id.
        Assistant.Answer longer = claude.call("change_timeline", Map.of("boardId", board, "timeline", timeline, "end",
                "2027-12-31", "addMilestones", List.of(Map.of("title", "Go live", "date", "2027-10-01"))));
        assertThat(longer.failed()).as(longer.result()).isFalse();
        read = claude.call("read_board", Map.of("boardId", board)).result();
        assertThat(JsonPath.<List<String>>read(read, AT.formatted(timeline) + ".scale")).containsExactly("week");
        String milestone = JsonPath.<List<String>>read(read, AT.formatted(timeline) + ".milestones[*].id").getFirst();
        claude.call("change_timeline", Map.of("boardId", board, "timeline", timeline, "remove", List.of(milestone)));
        read = claude.call("read_board", Map.of("boardId", board)).result();
        assertThat(JsonPath.<List<Object>>read(read, AT.formatted(timeline) + ".milestones[*]")).isEmpty();

        // A scale too fine for the span is refused with the one that fits.
        Assistant.Answer fine = claude.call("change_timeline",
                Map.of("boardId", board, "timeline", timeline, "scale", "day"));
        assertThat(fine.failed()).isTrue();
        assertThat(fine.result()).contains("week");

        // Off the timeline, a note is free again.
        claude.call("put_on_timeline", Map.of("boardId", board, "timeline", timeline, "notes",
                List.of(Map.of("id", note, "off", true))));
        read = claude.call("read_board", Map.of("boardId", board)).result();
        assertThat(JsonPath.<List<Object>>read(read, AT.formatted(note) + ".dated")).isEmpty();
    }

    private String personalToken(Browser browser, String access) {
        Browser.Response created = browser.post("/api/account/assistants/tokens",
                Map.of("name", "Claude", "access", access, "days", 90));
        assertThat(created.status()).as(created.body()).isEqualTo(201);
        return created.read("$.token");
    }
}
