package app.boardcraft.whiteboard;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.zip.ZipEntry;
import java.util.zip.ZipException;
import java.util.zip.ZipInputStream;
import java.util.zip.ZipOutputStream;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

import app.boardcraft.boards.Board;
import app.boardcraft.boards.BoardAccess;
import app.boardcraft.boards.Boards;
import app.boardcraft.boards.Role;
import app.boardcraft.images.BoardImages;
import app.boardcraft.images.BoardImages.Delivery;
import app.boardcraft.images.BoardImages.Uploaded;
import app.boardcraft.web.ApiException;
import app.boardcraft.whiteboard.ElementCheck.Incoming;

/**
 * Boards as files that can be imported again, here or on another instance: a ZIP
 * with {@code board.json} (the name, the background and the elements as they are
 * stored) and the images under {@code images/}. Members, invite links, reactions
 * and the history stay behind. See design.md of the change export-and-import-boards.
 */
@Service
public class BoardFiles {

    /** The format of {@code board.json}; a file of a later version is refused. */
    static final int VERSION = 1;

    static final String FORMAT = "boardcraft-board";

    /** The largest file that is imported: the elements and up to some images of 10 MB. */
    public static final int MAX_SIZE = 100 * 1024 * 1024;

    /** The most the unpacked file may hold, so that a small ZIP cannot unpack into a huge one. */
    private static final long MAX_UNPACKED = 200L * 1024 * 1024;

    private static final int MAX_JSON = 50 * 1024 * 1024;

    private static final Set<String> KNOWN_TYPES = Set.of("note", "shape", "text", "pen", "line", "icon", "emoji",
            "image", "timer", "video", "topic", "parking", "todo", "inbox", "pad", "table");

    private static final JsonMapper JSON = JsonMapper.builder().build();

    /** A board made from a file, and how many elements of the file were left out. */
    public record Imported(Board board, int skipped) {
    }

    private final BoardAccess access;

    private final Boards boards;

    private final BoardElements elements;

    private final BoardImages images;

    BoardFiles(BoardAccess access, Boards boards, BoardElements elements, BoardImages images) {
        this.access = access;
        this.boards = boards;
        this.elements = elements;
        this.images = images;
    }

    /** The board as a file, for every member. */
    public byte[] export(UUID boardId, UUID accountId) {
        Board board = this.access.require(boardId, accountId, Role.VIEWER);
        List<Element> content = this.elements.of(boardId);
        ObjectNode json = JSON.createObjectNode();
        json.put("format", FORMAT);
        json.put("version", VERSION);
        json.put("name", board.name());
        json.put("background", board.background());
        ArrayNode list = json.putArray("elements");
        Set<UUID> imageIds = new LinkedHashSet<>();
        for (Element element : content) {
            ObjectNode node = list.addObject();
            node.put("id", element.id().toString());
            node.put("type", element.type());
            node.put("z", element.z());
            node.set("data", element.data());
            JsonNode image = element.data().get("image");
            if (ElementCheck.SHOWS_IMAGE.contains(element.type()) && image != null && image.isString()) {
                imageIds.add(UUID.fromString(image.stringValue()));
            }
        }
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try (ZipOutputStream zip = new ZipOutputStream(out)) {
            ArrayNode imageList = json.putArray("images");
            Map<UUID, byte[]> files = new LinkedHashMap<>();
            for (UUID id : imageIds) {
                try {
                    Delivery delivery = this.images.open(id, accountId);
                    try (InputStream in = delivery.content()) {
                        files.put(id, in.readAllBytes());
                    }
                    imageList.addObject().put("id", id.toString()).put("contentType", delivery.contentType());
                }
                catch (ApiException ex) {
                    // An image that is gone or not stored here is left out; its element shows a gap.
                }
            }
            zip.putNextEntry(new ZipEntry("board.json"));
            zip.write(JSON.writerWithDefaultPrettyPrinter().writeValueAsBytes(json));
            zip.closeEntry();
            for (Map.Entry<UUID, byte[]> file : files.entrySet()) {
                zip.putNextEntry(new ZipEntry("images/" + file.getKey()));
                zip.write(file.getValue());
                zip.closeEntry();
            }
        }
        catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
        return out.toByteArray();
    }

    /**
     * A new board of the person from a file, with the same checks as for changes made
     * live. Elements of types this version does not know are left out and counted.
     */
    @Transactional
    public Imported importFile(UUID accountId, byte[] file) {
        if (file.length > MAX_SIZE) {
            throw new ApiException(HttpStatus.CONTENT_TOO_LARGE, "board_file_too_large",
                    "The file is larger than 100 MB.");
        }
        Map<String, byte[]> entries = unpack(file);
        byte[] boardJson = entries.get("board.json");
        if (boardJson == null) {
            throw broken();
        }
        JsonNode json;
        try {
            json = JSON.readTree(boardJson);
        }
        catch (JacksonException ex) {
            throw broken();
        }
        if (!json.isObject() || !FORMAT.equals(text(json.get("format"))) || !json.path("version").isIntegralNumber()) {
            throw broken();
        }
        if (json.get("version").intValue() > VERSION) {
            throw ApiException.badRequest("board_file_too_new",
                    "The file comes from a newer version of Boardcraft. Update this instance to import it.");
        }
        return importBoard(accountId, json, entries, false);
    }

    /**
     * A new board of the person from a board in the format of {@code board.json}
     * and the files it names, as made by the import from Miro. There an element
     * that breaks the rules is left out and counted, where a file is refused.
     */
    @Transactional
    public Imported importBoard(UUID accountId, JsonNode json, Map<String, byte[]> entries, boolean lenient) {
        JsonNode list = json.get("elements");
        if (list == null || !list.isArray()) {
            throw broken();
        }
        if (list.size() > BoardRooms.MAX_ELEMENTS) {
            throw ApiException.badRequest("board_file_too_large",
                    "The file holds more than " + BoardRooms.MAX_ELEMENTS + " elements.");
        }
        int skipped = 0;
        List<Incoming> incoming = new ArrayList<>();
        Set<UUID> seen = new HashSet<>();
        for (JsonNode element : list) {
            if (!element.isObject() || !KNOWN_TYPES.contains(text(element.get("type")))) {
                skipped++;
                continue;
            }
            Incoming checked;
            try {
                checked = ElementCheck.check(element);
            }
            catch (Refused ex) {
                if (lenient) {
                    skipped++;
                    continue;
                }
                throw ApiException.badRequest("invalid_board_file",
                        "The file holds an element that is not valid. Nothing was imported.");
            }
            if (!seen.add(checked.id())) {
                throw broken();
            }
            incoming.add(new Incoming(checked.id(), checked.type(), checked.z(), checked.data(), false, null));
        }
        String name = text(json.get("name"));
        if (name != null && name.strip().length() > 100) {
            name = name.strip().substring(0, 100).strip();
        }
        Board board = this.boards.create(accountId, name == null || name.isBlank() ? "Imported board" : name, null);
        String background = text(json.get("background"));
        if (Board.PLAIN.equals(background)) {
            this.boards.change(board.id(), accountId, null, background);
        }
        Map<UUID, String> imageTypes = new HashMap<>();
        for (JsonNode image : json.path("images")) {
            String id = text(image.get("id"));
            if (id != null && entries.containsKey("images/" + id)) {
                imageTypes.put(UUID.fromString(id), text(image.get("contentType")));
            }
        }
        Map<UUID, UUID> newImages = new HashMap<>();
        List<Incoming> placed = new ArrayList<>();
        for (Incoming element : incoming) {
            UUID image = ElementCheck.imageOf(element);
            if (image == null) {
                placed.add(element);
                continue;
            }
            byte[] bytes = entries.get("images/" + image);
            if (bytes == null || !imageTypes.containsKey(image) || !this.images.available()) {
                if (element.type().equals("image")) {
                    skipped++;
                }
                else {
                    // A video keeps playing without its picture.
                    ObjectNode data = element.data().deepCopy();
                    data.remove("image");
                    placed.add(new Incoming(element.id(), element.type(), element.z(), data, false, null));
                }
                continue;
            }
            UUID copy = newImages.get(image);
            if (copy == null) {
                Uploaded uploaded;
                try {
                    uploaded = this.images.upload(board.id(), accountId, bytes);
                }
                catch (ApiException ex) {
                    if (!lenient) {
                        throw ex;
                    }
                    // A picture this instance does not take, such as an unknown format.
                    skipped++;
                    continue;
                }
                copy = uploaded.id();
                newImages.put(image, copy);
            }
            ObjectNode data = element.data().deepCopy();
            data.put("image", copy.toString());
            placed.add(new Incoming(element.id(), element.type(), element.z(), data, false, null));
        }
        this.elements.put(board.id(), accountId, placed);
        return new Imported(this.access.require(board.id(), accountId, Role.OWNER), skipped);
    }

    private static Map<String, byte[]> unpack(byte[] file) {
        Map<String, byte[]> entries = new HashMap<>();
        long total = 0;
        try (ZipInputStream zip = new ZipInputStream(new ByteArrayInputStream(file))) {
            ZipEntry entry;
            while ((entry = zip.getNextEntry()) != null) {
                String name = entry.getName();
                if (entry.isDirectory() || !(name.equals("board.json") || name.matches("images/[0-9a-f-]{36}"))) {
                    continue;
                }
                long limit = name.equals("board.json") ? MAX_JSON : BoardImages.MAX_SIZE;
                byte[] bytes = zip.readNBytes((int) limit + 1);
                if (bytes.length > limit) {
                    throw ApiException.badRequest("board_file_too_large", "A part of the file is too large.");
                }
                total += bytes.length;
                if (total > MAX_UNPACKED || entries.size() > BoardRooms.MAX_ELEMENTS + 1) {
                    throw ApiException.badRequest("board_file_too_large", "The file unpacks to too much.");
                }
                entries.put(name, bytes);
            }
        }
        catch (ZipException ex) {
            throw broken();
        }
        catch (IOException ex) {
            throw broken();
        }
        if (entries.isEmpty()) {
            throw broken();
        }
        return entries;
    }

    private static String text(JsonNode node) {
        return node != null && node.isString() ? node.stringValue() : null;
    }

    private static ApiException broken() {
        return ApiException.badRequest("invalid_board_file", "The file is not a Boardcraft board file.");
    }
}
