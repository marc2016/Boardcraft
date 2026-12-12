package app.boardcraft.whiteboard;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ObjectNode;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Changes of single entries of a to-do list, as the server applies them. */
class TodoChangesTests {

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private static final String A = UUID.randomUUID().toString();

    private static final String B = UUID.randomUUID().toString();

    private static final String C = UUID.randomUUID().toString();

    private static ObjectNode list() {
        return ElementCheck.todo(json("{'x':0,'y':0,'w':240,'color':'yellow','title':'Plan','entries':["
                + "{'id':'" + A + "','text':'Book room','done':false},"
                + "{'id':'" + B + "','text':'Send invite','done':false}]}"));
    }

    private static ObjectNode json(String text) {
        return (ObjectNode) JSON.readTree(text.replace('\'', '"'));
    }

    private static List<String> texts(ObjectNode data) {
        List<String> texts = new ArrayList<>();
        data.get("entries").forEach((entry) -> texts.add(entry.get("text").stringValue()));
        return texts;
    }

    private static JsonNode entry(ObjectNode data, int index) {
        return data.get("entries").get(index);
    }

    @Test
    void ticksOneEntryAndKeepsTheRest() {
        ObjectNode ticked = TodoChanges.apply(list(), json("{'op':'done','entry':'" + A + "','done':true}"));

        assertThat(entry(ticked, 0).get("done").booleanValue()).isTrue();
        assertThat(entry(ticked, 1).get("done").booleanValue()).isFalse();
        assertThat(ticked.get("title").stringValue()).isEqualTo("Plan");
    }

    @Test
    void twoTicksOfDifferentEntriesBothTakeEffect() {
        ObjectNode first = TodoChanges.apply(list(), json("{'op':'done','entry':'" + A + "','done':true}"));
        ObjectNode both = TodoChanges.apply(first, json("{'op':'done','entry':'" + B + "','done':true}"));

        assertThat(entry(both, 0).get("done").booleanValue()).isTrue();
        assertThat(entry(both, 1).get("done").booleanValue()).isTrue();
    }

    @Test
    void addsAfterAnEntryFirstOrAtTheEnd() {
        ObjectNode added = TodoChanges.apply(list(),
                json("{'op':'add','after':'" + A + "','entry':{'id':'" + C + "','text':'Order food','done':false}}"));
        assertThat(texts(added)).containsExactly("Book room", "Order food", "Send invite");

        ObjectNode first = TodoChanges.apply(list(),
                json("{'op':'add','after':null,'entry':{'id':'" + C + "','text':'Start','done':false}}"));
        assertThat(texts(first)).containsExactly("Start", "Book room", "Send invite");

        ObjectNode gone = TodoChanges.apply(list(), json("{'op':'add','after':'" + UUID.randomUUID()
                + "','entry':{'id':'" + C + "','text':'Last','done':false}}"));
        assertThat(texts(gone)).containsExactly("Book room", "Send invite", "Last");
    }

    @Test
    void aRetriedAddChangesNothing() {
        assertThat(TodoChanges.apply(list(),
                json("{'op':'add','after':null,'entry':{'id':'" + A + "','text':'Again','done':false}}")))
            .isNull();
    }

    @Test
    void writesRemovesAndMoves() {
        assertThat(texts(TodoChanges.apply(list(), json("{'op':'text','entry':'" + B + "','text':'Mail invite'}"))))
            .containsExactly("Book room", "Mail invite");
        assertThat(texts(TodoChanges.apply(list(), json("{'op':'remove','entry':'" + A + "'}"))))
            .containsExactly("Send invite");
        assertThat(texts(TodoChanges.apply(list(), json("{'op':'move','entry':'" + B + "','after':null}"))))
            .containsExactly("Send invite", "Book room");
        assertThat(texts(TodoChanges.apply(list(), json("{'op':'move','entry':'" + A + "','after':'" + B + "'}"))))
            .containsExactly("Send invite", "Book room");
    }

    @Test
    void aChangeOfAMissingEntryChangesNothing() {
        String gone = UUID.randomUUID().toString();
        assertThat(TodoChanges.apply(list(), json("{'op':'done','entry':'" + gone + "','done':true}"))).isNull();
        assertThat(TodoChanges.apply(list(), json("{'op':'text','entry':'" + gone + "','text':'x'}"))).isNull();
        assertThat(TodoChanges.apply(list(), json("{'op':'remove','entry':'" + gone + "'}"))).isNull();
        assertThat(TodoChanges.apply(list(), json("{'op':'move','entry':'" + gone + "','after':null}"))).isNull();
    }

    @Test
    void refusesWhatIsNotAChange() {
        assertThatThrownBy(() -> TodoChanges.apply(list(), json("{'op':'shuffle'}"))).isInstanceOf(Refused.class)
            .hasMessage("invalid_todo");
        assertThatThrownBy(() -> TodoChanges.apply(list(), json("{'op':'done','entry':'nope','done':true}")))
            .hasMessage("invalid_todo");
        assertThatThrownBy(() -> TodoChanges.apply(list(), json("{'op':'done','entry':'" + A + "'}")))
            .hasMessage("invalid_todo");
        assertThatThrownBy(() -> TodoChanges.apply(list(),
                json("{'op':'text','entry':'" + A + "','text':'" + "x".repeat(1_001) + "'}")))
            .hasMessage("invalid_todo");
    }

    @Test
    void refusesThe201stEntry() {
        ObjectNode data = list();
        var entries = data.putArray("entries");
        for (int i = 0; i < ElementCheck.MAX_TODO_ENTRIES; i++) {
            entries.add(json("{'id':'" + UUID.randomUUID() + "','text':'','done':false}"));
        }

        assertThatThrownBy(() -> TodoChanges.apply(data, json(
                "{'op':'add','after':null,'entry':{'id':'" + UUID.randomUUID() + "','text':'','done':false}}")))
            .isInstanceOf(Refused.class)
            .hasMessage("invalid_element");
    }
}
