package app.boardcraft.whiteboard;

import java.util.UUID;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ObjectNode;

import static org.assertj.core.api.Assertions.assertThat;

/** Which changes a locked element takes. */
class LockCheckTests {

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private static final UUID ID = UUID.randomUUID();

    @Test
    void aStrokeMovesOnlyAsAWhole() {
        Element stroke = stored("pen", 1, """
                {"points": [0, 0, 10, 10, 20, 0], "color": "ink", "width": 2, "locked": true}""");

        assertThat(allowed(stroke, 1, """
                {"points": [5, -3, 15, 7, 25, -3], "color": "ink", "width": 2, "locked": true}""")).isTrue();
        assertThat(allowed(stroke, 1, """
                {"points": [5, -3, 15, 7, 30, -3], "color": "ink", "width": 2, "locked": true}""")).isFalse();
        assertThat(allowed(stroke, 1, """
                {"points": [0, 0, 10, 10, 20, 0], "color": "red", "width": 2, "locked": true}""")).isFalse();
    }

    @Test
    void aTopicIsPlacedAndUnfoldedByItsMap() {
        Element topic = stored("topic", 1, """
                {"x": 0, "y": 0, "w": 120, "h": 40, "text": "Idea", "side": "right", "order": 1,
                 "folded": true, "locked": true}""");

        assertThat(allowed(topic, 1, """
                {"x": 200, "y": 80, "w": 120, "h": 40, "text": "Idea", "side": "right", "order": 1,
                 "folded": false, "locked": true}""")).isTrue();
        assertThat(allowed(topic, 1, """
                {"x": 0, "y": 0, "w": 120, "h": 40, "text": "Other", "side": "right", "order": 1,
                 "folded": true, "locked": true}""")).isFalse();
    }

    @Test
    void aShapeKeepsItsSize() {
        Element shape = stored("shape", 1, """
                {"x": 0, "y": 0, "w": 100, "h": 100, "shape": "rectangle", "color": "blue", "fill": false,
                 "text": "", "locked": true}""");

        assertThat(allowed(shape, 1, """
                {"x": 0, "y": 0, "w": 200, "h": 100, "shape": "rectangle", "color": "blue", "fill": false,
                 "text": "", "locked": true}""")).isFalse();
    }

    @Test
    void unlockingChangesNothingElse() {
        Element note = stored("note", 1, """
                {"x": 0, "y": 0, "w": 160, "h": 160, "color": "yellow", "text": "Hi", "locked": true}""");

        assertThat(allowed(note, 1, """
                {"x": 0, "y": 0, "w": 160, "h": 160, "color": "yellow", "text": "Hi"}""")).isTrue();
        assertThat(allowed(note, 1, """
                {"x": 40, "y": 0, "w": 160, "h": 160, "color": "yellow", "text": "Hi"}""")).isFalse();
        assertThat(allowed(note, 2, """
                {"x": 0, "y": 0, "w": 160, "h": 160, "color": "yellow", "text": "Hi"}""")).isFalse();
    }

    private static Element stored(String type, double z, String data) {
        ElementCheck.Incoming clean = incoming(type, z, data);
        return new Element(ID, type, z, clean.data(), 1, false);
    }

    private static boolean allowed(Element stored, double z, String data) {
        return LockCheck.allowed(stored, incoming(stored.type(), z, data));
    }

    private static ElementCheck.Incoming incoming(String type, double z, String data) {
        ObjectNode element = JSON.createObjectNode().put("id", ID.toString()).put("type", type).put("z", z);
        element.set("data", JSON.readTree(data));
        return ElementCheck.check(element);
    }
}
