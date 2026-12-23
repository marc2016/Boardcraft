package app.boardcraft.whiteboard;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Stream;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import app.boardcraft.whiteboard.MindMapLayout.Topic;

/**
 * The layouts of mind maps, tables and timelines give the places that the web app gives:
 * the cases are shared with {@code frontend/src/whiteboard/layoutCases.test.ts},
 * which writes what is expected.
 */
class LayoutCasesTests {

    private static final JsonMapper JSON = JsonMapper.builder().build();

    static Stream<Path> mindMaps() throws IOException {
        return cases("mindmap");
    }

    static Stream<Path> tables() throws IOException {
        return cases("table");
    }

    static Stream<Path> timelines() throws IOException {
        return cases("timeline");
    }

    static Stream<Path> notes() throws IOException {
        return cases("note");
    }

    private static Stream<Path> cases(String kind) throws IOException {
        try (Stream<Path> files = Files.list(Path.of("src/test/resources/layout-cases", kind))) {
            List<Path> found = files.filter((file) -> file.toString().endsWith(".json")).sorted().toList();
            assertThat(found).isNotEmpty();
            return found.stream();
        }
    }

    @ParameterizedTest
    @MethodSource("mindMaps")
    void aMindMapIsLaidOutAsInTheApp(Path file) {
        JsonNode data = JSON.readTree(file.toFile());
        List<Topic> topics = new ArrayList<>();
        for (JsonNode topic : data.get("topics")) {
            topics.add(new Topic(UUID.fromString(topic.get("id").asString()),
                    topic.has("parent") ? UUID.fromString(topic.get("parent").asString()) : null,
                    topic.get("side").asString(), topic.get("order").asDouble(), topic.get("folded").asBoolean(),
                    topic.get("x").asDouble(), topic.get("y").asDouble(), topic.get("w").asDouble(),
                    topic.get("h").asDouble()));
        }
        Map<UUID, double[]> placed = MindMapLayout.layoutOf(MindMapLayout.forestOf(topics),
                UUID.fromString(data.get("centre").asString()));
        JsonNode expected = data.get("expected");
        assertThat(placed).hasSize(expected.size());
        placed.forEach((id, at) -> {
            JsonNode want = expected.get(id.toString());
            assertThat(want).as("topic %s", id).isNotNull();
            assertThat(at).as("topic %s", id).containsExactly(want.get("x").asDouble(), want.get("y").asDouble());
        });
    }

    @ParameterizedTest
    @MethodSource("tables")
    void aTableIsLaidOutAsInTheApp(Path file) {
        JsonNode data = JSON.readTree(file.toFile());
        JsonNode table = data.get("table");
        List<TableCells.Note> notes = new ArrayList<>();
        for (JsonNode note : data.get("notes")) {
            notes.add(new TableCells.Note(UUID.fromString(note.get("id").asString()), note.get("w").asDouble(),
                    note.get("h").asDouble(), UUID.fromString(note.get("column").asString()),
                    note.has("row") ? UUID.fromString(note.get("row").asString()) : null,
                    note.get("order").asDouble()));
        }
        TableCells.Layout layout = TableCells.layout(table.get("x").asDouble(), table.get("y").asDouble(),
                ids(table.get("columns")), ids(table.get("rows")), notes);
        JsonNode expected = data.get("expected");
        assertThat(layout.w()).isEqualTo(expected.get("w").asDouble());
        assertThat(layout.h()).isEqualTo(expected.get("h").asDouble());
        assertThat(layout.notes()).hasSize(expected.get("notes").size());
        layout.notes().forEach((id, at) -> {
            JsonNode want = expected.get("notes").get(id.toString());
            assertThat(at).as("note %s", id).containsExactly(want.get("x").asDouble(), want.get("y").asDouble());
        });
    }

    private static List<UUID> ids(JsonNode list) {
        List<UUID> ids = new ArrayList<>();
        list.forEach((id) -> ids.add(UUID.fromString(id.asString())));
        return ids;
    }

    @ParameterizedTest
    @MethodSource("notes")
    void aNoteIsMadeHighEnoughForItsText(Path file) {
        JsonNode data = JSON.readTree(file.toFile());
        assertThat(NoteFit.height(data.get("text").asString(), data.get("w").asDouble(), data.get("h").asDouble()))
            .isEqualTo(data.get("expected").get("h").asDouble());
    }

    @ParameterizedTest
    @MethodSource("timelines")
    void aTimelineIsLaidOutAsInTheApp(Path file) {
        JsonNode data = JSON.readTree(file.toFile());
        List<TimelineLayout.Note> notes = new ArrayList<>();
        for (JsonNode note : data.get("notes")) {
            notes.add(new TimelineLayout.Note(UUID.fromString(note.get("id").asString()), note.get("w").asDouble(),
                    note.get("h").asDouble(), note.get("date").asString()));
        }
        TimelineLayout.Layout layout = TimelineLayout.layout(data.get("timeline"), notes);
        JsonNode expected = data.get("expected");
        assertThat(layout.w()).isEqualTo(expected.get("w").asDouble());
        assertThat(layout.h()).isEqualTo(expected.get("h").asDouble());
        assertThat(layout.notes()).hasSize(expected.get("notes").size());
        layout.notes().forEach((id, at) -> {
            JsonNode want = expected.get("notes").get(id.toString());
            assertThat(at).as("note %s", id).containsExactly(want.get("x").asDouble(), want.get("y").asDouble());
        });
    }
}
