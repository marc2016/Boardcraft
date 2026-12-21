package app.boardcraft.whiteboard;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.zip.Deflater;
import java.util.zip.ZipEntry;
import java.util.zip.ZipException;
import java.util.zip.ZipFile;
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
import app.boardcraft.images.BoardVideos;
import app.boardcraft.videos.VideoLinks;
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

    /** The largest picture the import from Miro takes. */
    public static final int MAX_SIZE = 100 * 1024 * 1024;

    /** The largest file that is imported: the elements, images and uploaded videos. */
    public static final long MAX_FILE = 2L * 1024 * 1024 * 1024;

    /** The most the unpacked file may hold, so that a small ZIP cannot unpack into a huge one. */
    private static final long MAX_UNPACKED = MAX_FILE;

    private static final int MAX_JSON = 50 * 1024 * 1024;

    private static final Set<String> KNOWN_TYPES = Set.of("note", "shape", "text", "pen", "line", "icon", "emoji",
            "image", "timer", "video", "topic", "parking", "todo", "inbox", "pad", "dotpool", "dot", "mood", "poll", "ranking",
            "table", "timeline", "room", "link", "matrix", "wheel");

    private static final JsonMapper JSON = JsonMapper.builder().build();

    /** A board made from a file, and how many elements of the file were left out. */
    public record Imported(Board board, int skipped) {
    }

    private final BoardAccess access;

    private final Boards boards;

    private final BoardElements elements;

    private final BoardImages images;

    private final BoardVideos videoFiles;

    BoardFiles(BoardAccess access, Boards boards, BoardElements elements, BoardImages images,
            BoardVideos videoFiles) {
        this.access = access;
        this.boards = boards;
        this.elements = elements;
        this.images = images;
        this.videoFiles = videoFiles;
    }

    /**
     * Writes the board as a file, for every member, as a stream: the images and
     * uploaded videos first, then {@code board.json}, which lists those that were
     * written. Nothing is held in memory but one image at a time.
     */
    public void export(UUID boardId, UUID accountId, OutputStream out) throws IOException {
        Board board = this.access.require(boardId, accountId, Role.VIEWER);
        List<Element> content = this.elements.of(boardId);
        ObjectNode json = JSON.createObjectNode();
        json.put("format", FORMAT);
        json.put("version", VERSION);
        json.put("name", board.name());
        json.put("background", board.background());
        ArrayNode list = json.putArray("elements");
        Set<UUID> imageIds = new LinkedHashSet<>();
        Set<UUID> videoIds = new LinkedHashSet<>();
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
            if (element.type().equals("video") && VideoLinks.FILE.equals(text(element.data().get("provider")))) {
                videoIds.add(UUID.fromString(element.data().get("video").stringValue()));
            }
        }
        ZipOutputStream zip = new ZipOutputStream(out);
        ArrayNode imageList = json.putArray("images");
        for (UUID id : imageIds) {
            byte[] bytes;
            String contentType;
            try {
                Delivery delivery = this.images.open(id, accountId);
                try (InputStream in = delivery.content()) {
                    bytes = in.readAllBytes();
                }
                contentType = delivery.contentType();
            }
            catch (ApiException ex) {
                // An image that is gone or not stored here is left out; its element shows a gap.
                continue;
            }
            zip.putNextEntry(new ZipEntry("images/" + id));
            zip.write(bytes);
            zip.closeEntry();
            imageList.addObject().put("id", id.toString()).put("contentType", contentType);
        }
        ArrayNode videoList = json.putArray("videos");
        // Videos are compressed already.
        zip.setLevel(Deflater.NO_COMPRESSION);
        for (UUID id : videoIds) {
            zip.putNextEntry(new ZipEntry("videos/" + id));
            Optional<String> contentType = this.videoFiles.write(boardId, id, zip);
            zip.closeEntry();
            // A video whose file is missing leaves an empty entry, which the import ignores.
            contentType.ifPresent((type) -> videoList.addObject().put("id", id.toString()).put("contentType", type));
        }
        zip.setLevel(Deflater.DEFAULT_COMPRESSION);
        zip.putNextEntry(new ZipEntry("board.json"));
        zip.write(JSON.writerWithDefaultPrettyPrinter().writeValueAsBytes(json));
        zip.closeEntry();
        zip.finish();
    }

    /**
     * A new board of the person from a file read from a stream, with the same checks
     * as for changes made live. The file is kept in a temporary file while it is
     * read, never in memory as a whole. Elements of types this version does not
     * know are left out and counted.
     */
    @Transactional
    public Imported importFile(UUID accountId, InputStream body) {
        Path file;
        try {
            file = Files.createTempFile("boardcraft-import-", ".zip");
        }
        catch (IOException ex) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "board_file_not_read",
                    "The file could not be read. Try again later.");
        }
        try {
            receive(body, file);
            try (ZipFile zip = new ZipFile(file.toFile())) {
                return importZip(accountId, zip);
            }
            catch (ZipException ex) {
                throw broken();
            }
            catch (IOException ex) {
                throw broken();
            }
        }
        finally {
            try {
                Files.deleteIfExists(file);
            }
            catch (IOException ex) {
                // The temporary folder is emptied when the container starts again.
            }
        }
    }

    private Imported importZip(UUID accountId, ZipFile zip) throws IOException {
        Map<String, byte[]> entries = new HashMap<>();
        Map<UUID, ZipEntry> videos = new HashMap<>();
        long total = 0;
        long videoLimit = this.videoFiles.limit();
        boolean miroBackup = false;
        var all = zip.entries();
        int count = 0;
        while (all.hasMoreElements()) {
            ZipEntry entry = all.nextElement();
            String name = entry.getName();
            if (++count > BoardRooms.MAX_ELEMENTS * 3 + 1) {
                throw ApiException.badRequest("board_file_too_large", "The file unpacks to too much.");
            }
            if (entry.isDirectory()) {
                continue;
            }
            if (name.equals("canvas.json") || name.endsWith("/canvas.json")) {
                // The board of a Miro backup (.rtb), which Miro encrypts.
                miroBackup = true;
            }
            if (name.matches("videos/[0-9a-f-]{36}")) {
                // Read later, straight into a temporary file; the size is checked again while copying.
                long size = entry.getSize();
                if (videoLimit > 0 && size > videoLimit) {
                    throw new ApiException(HttpStatus.CONTENT_TOO_LARGE, "board_file_video_too_large",
                            "A video in the file is larger than " + (videoLimit / (1024 * 1024)) + " MB.");
                }
                total += Math.max(size, 0);
                videos.put(UUID.fromString(name.substring("videos/".length())), entry);
            }
            else if (name.equals("board.json") || name.matches("images/[0-9a-f-]{36}")) {
                long limit = name.equals("board.json") ? MAX_JSON : BoardImages.MAX_SIZE;
                byte[] bytes;
                try (InputStream in = zip.getInputStream(entry)) {
                    bytes = in.readNBytes((int) limit + 1);
                }
                if (bytes.length > limit) {
                    throw ApiException.badRequest("board_file_too_large", "A part of the file is too large.");
                }
                total += bytes.length;
                entries.put(name, bytes);
            }
            if (total > MAX_UNPACKED) {
                throw ApiException.badRequest("board_file_too_large", "The file unpacks to too much.");
            }
        }
        byte[] boardJson = entries.get("board.json");
        if (boardJson == null && miroBackup) {
            throw ApiException.badRequest("miro_backup_file",
                    "Miro encrypts its backup files (.rtb), so they cannot be imported. "
                            + "Import the board by its link instead.");
        }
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
        return importBoard(accountId, json, entries, false, (boardId, id) -> {
            ZipEntry entry = videos.get(id);
            if (entry == null) {
                return Optional.empty();
            }
            return extract(zip, entry, videoLimit).flatMap((path) -> {
                try {
                    return this.videoFiles.adopt(boardId, accountId, path);
                }
                finally {
                    try {
                        Files.deleteIfExists(path);
                    }
                    catch (IOException ex) {
                        // The temporary folder is emptied when the container starts again.
                    }
                }
            });
        });
    }

    /** A video of the file in a temporary file, or empty if it is empty or uploads are off. */
    private static Optional<Path> extract(ZipFile zip, ZipEntry entry, long limit) {
        if (limit <= 0) {
            return Optional.empty();
        }
        try {
            Path path = Files.createTempFile("boardcraft-import-video-", ".tmp");
            try (InputStream in = zip.getInputStream(entry); OutputStream out = Files.newOutputStream(path)) {
                byte[] buffer = new byte[64 * 1024];
                long total = 0;
                int read;
                while ((read = in.read(buffer)) != -1) {
                    total += read;
                    if (total > limit) {
                        Files.deleteIfExists(path);
                        throw new ApiException(HttpStatus.CONTENT_TOO_LARGE, "board_file_video_too_large",
                                "A video in the file is larger than " + (limit / (1024 * 1024)) + " MB.");
                    }
                    out.write(buffer, 0, read);
                }
                if (total == 0) {
                    Files.deleteIfExists(path);
                    return Optional.empty();
                }
            }
            return Optional.of(path);
        }
        catch (IOException ex) {
            throw broken();
        }
    }

    /** Copies the request into the file, refusing it once it is larger than a board file may be. */
    private static void receive(InputStream body, Path file) {
        try (OutputStream out = Files.newOutputStream(file)) {
            byte[] buffer = new byte[64 * 1024];
            long total = 0;
            int read;
            while ((read = body.read(buffer)) != -1) {
                total += read;
                if (total > MAX_FILE) {
                    throw new ApiException(HttpStatus.CONTENT_TOO_LARGE, "board_file_too_large",
                            "The file is larger than 2 GB.");
                }
                out.write(buffer, 0, read);
            }
        }
        catch (IOException ex) {
            throw broken();
        }
    }

    /** Stores the video file of an element for the new board: its new id, or empty if it cannot be had. */
    @FunctionalInterface
    public interface VideoSource {

        Optional<UUID> store(UUID boardId, UUID videoId);

        VideoSource NONE = (boardId, videoId) -> Optional.empty();
    }

    /** As {@link #importBoard(UUID, JsonNode, Map, boolean, VideoSource)}, for a source without video files. */
    @Transactional
    public Imported importBoard(UUID accountId, JsonNode json, Map<String, byte[]> entries, boolean lenient) {
        return importBoard(accountId, json, entries, lenient, VideoSource.NONE);
    }

    /**
     * A new board of the person from a board in the format of {@code board.json}
     * and the files it names, as made by the import from Miro. There an element
     * that breaks the rules is left out and counted, where a file is refused.
     */
    @Transactional
    public Imported importBoard(UUID accountId, JsonNode json, Map<String, byte[]> entries, boolean lenient,
            VideoSource videoSource) {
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
        Map<UUID, UUID> newVideos = new HashMap<>();
        List<Incoming> placed = new ArrayList<>();
        for (Incoming original : incoming) {
            Incoming element = original;
            UUID videoFile = ElementCheck.videoFileOf(element);
            if (videoFile != null) {
                // A file that is missing or not taken here gets a record without a file: the element stays, says
                // that it cannot be played, and can still be moved.
                UUID copy = newVideos.computeIfAbsent(videoFile, (id) -> videoSource.store(board.id(), id)
                    .orElseGet(() -> this.videoFiles.missing(board.id(), accountId)));
                ObjectNode data = element.data().deepCopy();
                data.put("video", copy.toString());
                element = new Incoming(element.id(), element.type(), element.z(), data, false, null);
            }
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

    private static String text(JsonNode node) {
        return node != null && node.isString() ? node.stringValue() : null;
    }

    private static ApiException broken() {
        return ApiException.badRequest("invalid_board_file", "The file is not a Boardcraft board file.");
    }
}
