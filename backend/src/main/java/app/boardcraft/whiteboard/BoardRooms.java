package app.boardcraft.whiteboard;

import java.io.IOException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Random;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.TimeUnit;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

import app.boardcraft.accounts.Account;
import app.boardcraft.accounts.AccountRepository;
import app.boardcraft.accounts.AccountSessions;
import app.boardcraft.accounts.InstanceSettings;
import app.boardcraft.accounts.SessionsEnded;
import app.boardcraft.boards.Board;
import app.boardcraft.boards.BoardAccess;
import app.boardcraft.boards.BoardChanged;
import app.boardcraft.boards.Boards;
import app.boardcraft.boards.GuestLinks;
import app.boardcraft.boards.Role;
import app.boardcraft.config.BoardcraftSettings;
import app.boardcraft.images.BoardImages;
import app.boardcraft.images.BoardVideos;
import app.boardcraft.web.ApiException;
import app.boardcraft.whiteboard.BoardTimers.BoardTimer;
import app.boardcraft.whiteboard.ElementCheck.Incoming;
import app.boardcraft.whiteboard.ElementTimers.ElementTimer;

/**
 * The people who have a board open right now, one room per board. A room takes
 * the changes of its connections one after the other, stores them and sends
 * them to everybody in that order; that order is what all browsers end up with.
 * Pointers and selections are passed on and never stored. The board's timer
 * is stored, but is no element: it is not part of anybody's history and does
 * not count as working on the board. Timer elements are elements, but how
 * they run is kept apart from them, the same way: starting or pausing one is no
 * change of the board.
 *
 * Rooms live in the memory of this process: people on the same board have to be
 * connected to the same server.
 */
@Component
public class BoardRooms {

    /** The most elements a board holds. */
    public static final int MAX_ELEMENTS = 5_000;

    /** The most elements or ids in one message. */
    static final int MAX_BATCH = 1_000;

    /** Closing a connection because the board is not there for the person any more. */
    static final CloseStatus GONE = new CloseStatus(4404, "board not found");

    /** Closing a connection because the board already has as many guests as it takes. */
    static final CloseStatus TOO_MANY_GUESTS = new CloseStatus(4429, "too many guests");

    /** The most guests on one board at the same time. */
    static final int MAX_GUESTS = 30;

    /** What a guest may send; everything else is refused. Editing is checked as for members. */
    private static final Set<String> GUEST_MESSAGES = Set.of("put", "delete", "move", "cursor", "view", "follow",
            "selection", "timer", "video", "todo", "highlight", "ping", "chat", "unchat", "chat_more",
            "chat_unread", "react", "mood", "poll", "ranking", "wheel");

    /** Closing a connection because the session it was opened with has ended. */
    static final CloseStatus SIGNED_OUT = new CloseStatus(4401, "not signed in");

    private static final int COLOURS = 8;

    /** "Last worked on" of the board is written at most this often per person. */
    private static final Duration NOTE_EVERY = Duration.ofSeconds(30);

    private static final Logger log = LoggerFactory.getLogger(BoardRooms.class);

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private final BoardImages images;

    private final BoardVideos videoFiles;

    private final Map<UUID, Room> rooms = new ConcurrentHashMap<>();

    private final BoardElements elements;

    private final ElementReactions reactions;

    private final ElementComments comments;

    private final BoardChat chat;

    private final ElementParkings parkings;

    private final BoardTimers timers;

    private final BoardBreakouts breakouts;

    /** Spreads people over the rooms of a breakout. */
    private final Random random = new SecureRandom();

    private final ElementTimers elementTimers;

    private final BoardAccess access;

    private final Boards boards;

    private final AccountRepository accounts;

    private final AccountSessions sessions;

    private final JdbcClient jdbc;

    private final Clock clock;

    private final InstanceSettings instanceSettings;

    private final NoteInboxes inboxes;

    private final BoardcraftSettings settings;

    private final GuestLinks guests;

    BoardRooms(GuestLinks guests, BoardElements elements, ElementReactions reactions, ElementParkings parkings, BoardTimers timers,
            ElementTimers elementTimers,
            BoardAccess access, Boards boards, AccountRepository accounts, AccountSessions sessions, JdbcClient jdbc,
            Clock clock, BoardImages images, BoardVideos videos, NoteInboxes inboxes, BoardcraftSettings settings,
            InstanceSettings instanceSettings, ElementComments comments, BoardChat chat, BoardBreakouts breakouts) {
        this.breakouts = breakouts;
        this.comments = comments;
        this.chat = chat;
        this.guests = guests;
        this.inboxes = inboxes;
        this.settings = settings;
        this.instanceSettings = instanceSettings;
        this.elementTimers = elementTimers;
        this.images = images;
        this.videoFiles = videos;
        this.elements = elements;
        this.reactions = reactions;
        this.parkings = parkings;
        this.timers = timers;
        this.access = access;
        this.boards = boards;
        this.accounts = accounts;
        this.sessions = sessions;
        this.jdbc = jdbc;
        this.clock = clock;
    }

    /** One open board in one browser tab. */
    final class Connection {

        private final String id = UUID.randomUUID().toString();

        private final WebSocketSession socket;

        private final UUID boardId;

        /** Null for a guest. */
        private final UUID accountId;

        /** The guest this connection belongs to, or null for a member. */
        private final UUID guestId;

        /** Null for a guest. */
        private final String httpSessionId;

        private final String name;

        /** The address of the person's profile picture when they connected, or null. */
        private String picture;

        private volatile Role role;

        private volatile int colour;

        /** When this connection sent its last live reactions, the oldest first. */
        private final ArrayDeque<Long> liveSentAt = new ArrayDeque<>();

        /** When this connection sent its last highlights, the oldest first. */
        private final ArrayDeque<Long> highlightSentAt = new ArrayDeque<>();
        /** When this connection last brought people to its view, the oldest first. */
        private final ArrayDeque<Long> bringSentAt = new ArrayDeque<>();
        /** When this connection sent its last chat messages, the oldest first. */
        private final ArrayDeque<Long> chatSentAt;

        /**
         * What was sent to a connection without a socket: one that stands in for a person whose assistant
         * runs a command of the board. Null for a connection of a browser.
         */
        private final List<JsonNode> told;

        private Connection(WebSocketSession socket, UUID boardId, UUID accountId, String httpSessionId, String name,
                Role role) {
            this(socket, boardId, accountId, null, httpSessionId, name, role);
        }

        private Connection(WebSocketSession socket, UUID boardId, UUID accountId, UUID guestId, String httpSessionId,
                String name, Role role) {
            this.socket = socket;
            this.boardId = boardId;
            this.accountId = accountId;
            this.guestId = guestId;
            this.httpSessionId = httpSessionId;
            this.name = name;
            this.role = role;
            this.chatSentAt = new ArrayDeque<>();
            this.told = null;
        }

        /** Stands in for a person whose assistant runs a command; nothing is sent anywhere. */
        private Connection(UUID boardId, UUID accountId, String name, Role role, ArrayDeque<Long> chatSentAt) {
            this.socket = null;
            this.boardId = boardId;
            this.accountId = accountId;
            this.guestId = null;
            this.httpSessionId = null;
            this.name = name;
            this.role = role;
            this.chatSentAt = chatSentAt;
            this.told = new ArrayList<>();
        }

        boolean guest() {
            return this.guestId != null;
        }

        /** The account, or the guest: the same person on every tab. */
        UUID person() {
            return this.guest() ? this.guestId : this.accountId;
        }

        /** The name for the history, for a guest; null for a member. */
        String guestName() {
            return this.guest() ? this.name : null;
        }
    }

    private static final class Room {

        private final UUID boardId;

        private final List<Connection> connections = new CopyOnWriteArrayList<>();

        /** The ids of the elements on the board, to count them without asking the database. */
        private final Set<UUID> live;

        private final Map<UUID, Instant> noted = new HashMap<>();

        /** Set when the last connection left and the room was given up; nobody joins it any more. */
        private boolean closed;

        /** The board's timer as it is stored, or null. Only changed through the room. */
        private BoardTimer timer;

        /** The board's breakout as it is stored, or null. Only changed through the room. */
        private Breakout breakout;

        /** The run of the timer whose end everybody was told of. */
        private UUID endTold;

        /** How the timer elements run, by element, as stored. A timer that was reset has none. */
        private final Map<UUID, ElementTimer> elementTimers = new HashMap<>();

        /** The runs of timer elements whose end everybody was told of. */
        private final Set<UUID> elementEndsTold = new HashSet<>();

        /**
         * Where the videos played for everybody are, by element. Kept only while
         * the room is open: when everybody has left, they are forgotten.
         */
        private final Map<UUID, Playback> videos = new HashMap<>();

        /** When each open note inbox closes, by element, as stored. */
        private final Map<UUID, Instant> openInboxes = new HashMap<>();

        private Room(UUID boardId, Set<UUID> live, BoardTimer timer, List<ElementTimer> elementTimers,
                List<NoteInboxes.Open> inboxes, Instant now) {
            this.boardId = boardId;
            this.live = live;
            this.timer = timer;
            inboxes.forEach((inbox) -> this.openInboxes.put(inbox.elementId(), inbox.closesAt()));
            // A timer that ran out while nobody was here needs no telling: nobody saw it run.
            if (timer != null && timer.countdown().ended(now)) {
                this.endTold = timer.countdown().run();
            }
            for (ElementTimer elementTimer : elementTimers) {
                this.elementTimers.put(elementTimer.element(), elementTimer);
                if (elementTimer.ended(now)) {
                    this.elementEndsTold.add(elementTimer.run());
                }
            }
        }
    }

    /** How busy this instance is: counts only, nobody named. */
    public record Load(int connections, int people, int guests, int boards) {
    }

    /** The open connections, the distinct people on them (guests among them) and the boards open. */
    public Load load() {
        int connections = 0;
        int boards = 0;
        Set<UUID> people = new HashSet<>();
        Set<UUID> guests = new HashSet<>();
        for (Room room : this.rooms.values()) {
            List<Connection> open = List.copyOf(room.connections);
            if (open.isEmpty()) {
                continue;
            }
            boards++;
            connections += open.size();
            for (Connection connection : open) {
                people.add(connection.person());
                if (connection.guest()) {
                    guests.add(connection.guestId);
                }
            }
        }
        return new Load(connections, people.size(), guests.size(), boards);
    }

    // ---- Coming and going ---------------------------------------------------------

    /**
     * Lets a member into the room of a board and tells them everything about it.
     * @return the connection, or null if the board is not there for this person (the socket is closed then)
     */
    Connection join(WebSocketSession socket, UUID boardId, UUID accountId, String httpSessionId) {
        Board board;
        try {
            board = this.access.require(boardId, accountId, Role.VIEWER);
        }
        catch (ApiException ex) {
            close(socket, GONE);
            return null;
        }
        Account account = this.accounts.findById(accountId).orElse(null);
        String name = account != null ? account.displayName() : "";
        Connection connection = new Connection(socket, boardId, accountId, httpSessionId, name, board.role());
        connection.picture = account != null ? account.picture() : null;
        return enter(connection, board.name(), board.background());
    }

    /**
     * Lets a guest into the room of a board (#13). The guest endpoints have checked the link and the guest.
     * @return the connection, or null if the board has as many guests as it takes (the socket is closed then)
     */
    Connection joinGuest(WebSocketSession socket, UUID boardId, UUID guestId, String name, Role role) {
        Optional<String[]> board = this.jdbc.sql("SELECT name, background FROM boards WHERE id = ? AND deleted_at IS NULL")
            .param(boardId)
            .query((rs, row) -> new String[] { rs.getString("name"), rs.getString("background") })
            .optional();
        if (board.isEmpty()) {
            close(socket, GONE);
            return null;
        }
        Connection connection = new Connection(socket, boardId, null, guestId, null, name, role);
        Room room = this.rooms.get(boardId);
        if (room != null) {
            synchronized (room) {
                long guests = room.connections.stream()
                    .filter(Connection::guest)
                    .map(Connection::person)
                    .filter((other) -> !other.equals(guestId))
                    .distinct()
                    .count();
                if (guests >= MAX_GUESTS) {
                    close(socket, TOO_MANY_GUESTS);
                    return null;
                }
            }
        }
        return enter(connection, board.get()[0], board.get()[1]);
    }

    private Connection enter(Connection connection, String boardName, String background) {
        UUID boardId = connection.boardId;
        // The room's lock is never taken while the map is held, so that leaving
        // (room first, then map) cannot block against joining.
        while (true) {
            Room room = this.rooms.computeIfAbsent(boardId, this::newRoom);
            synchronized (room) {
                if (room.closed) {
                    continue;
                }
                connection.colour = colourFor(room, connection.person());
                boolean placed = placeLateComer(room, connection);
                // Sent before the connection is in the room: no change can slip in between.
                send(connection, init(room, connection, boardName, background));
                room.connections.add(connection);
                sendToOthers(room, connection, person(message("joined"), connection));
                if (placed) {
                    sendToOthers(room, connection, breakoutMessage(room, null, null));
                }
                return connection;
            }
        }
    }

    private Room newRoom(UUID boardId) {
        Room room = new Room(boardId, this.elements.idsOf(boardId), this.timers.of(boardId).orElse(null),
                this.elementTimers.of(boardId), this.inboxes.of(boardId), this.clock.instant());
        Breakout breakout = this.breakouts.of(boardId).orElse(null);
        if (breakout != null && breakout.forgotten(this.clock.instant())) {
            this.breakouts.delete(boardId);
            breakout = null;
        }
        room.breakout = breakout;
        return room;
    }

    void leave(Connection connection) {
        Room room = this.rooms.get(connection.boardId);
        if (room == null) {
            return;
        }
        synchronized (room) {
            if (room.connections.remove(connection)) {
                sendToAll(room, message("left").put("id", connection.id));
            }
            if (room.connections.isEmpty() && !room.closed) {
                room.closed = true;
                this.rooms.remove(connection.boardId, room);
            }
        }
    }

    /** One of eight colours, the same for an account on every visit unless somebody present has it. */
    private static int colourFor(Room room, UUID accountId) {
        Set<Integer> taken = new HashSet<>();
        for (Connection other : room.connections) {
            if (other.person().equals(accountId)) {
                return other.colour;
            }
            taken.add(other.colour);
        }
        int wanted = Math.floorMod(accountId.hashCode(), COLOURS);
        for (int step = 0; step < COLOURS; step++) {
            int colour = (wanted + step) % COLOURS;
            if (!taken.contains(colour)) {
                return colour;
            }
        }
        return wanted;
    }

    // ---- Messages from a browser --------------------------------------------------

    void handle(Connection connection, String text) {
        JsonNode message;
        try {
            message = JSON.readTree(text);
        }
        catch (JacksonException ex) {
            refuse(connection, null, "invalid_message");
            return;
        }
        Room room = this.rooms.get(connection.boardId);
        if (room == null || !message.isObject()) {
            return;
        }
        Long seq = message.get("seq") != null && message.get("seq").isIntegralNumber() ? message.get("seq").longValue()
                : null;
        String type = string(message.get("type"));
        if (connection.guest() && !GUEST_MESSAGES.contains(type)) {
            refuse(connection, seq, "forbidden");
            return;
        }
        try {
            switch (type) {
                case "put" -> put(room, connection, seq, message.get("elements"));
                case "delete" -> delete(room, connection, seq, message.get("ids"));
                case "move" -> move(room, connection, message.get("elements"));
                case "cursor" -> cursor(room, connection, message);
                case "view" -> view(room, connection, message);
                case "follow" -> follow(room, connection, message);
                case "live" -> live(room, connection, message);
                case "highlight" -> highlight(room, connection, message.get("ids"));
                case "bring" -> bring(room, connection, message);
                case "selection" -> selection(room, connection, message.get("ids"));
                case "react" -> react(room, connection, seq, message);
                case "comment" -> comment(room, connection, seq, message);
                case "uncomment" -> uncomment(room, connection, seq, message);
                case "chat" -> chat(room, connection, seq, message);
                case "unchat" -> unchat(room, connection, seq, message);
                case "chat_more" -> chatMore(room, connection, seq, message);
                case "chat_unread" -> chatUnread(room, connection, seq, message);
                case "park" -> park(room, connection, seq, message);
                case "unpark-all" -> unparkAll(room, connection, seq, message);
                case "timer" -> timer(room, connection, seq, message);
                case "video" -> video(room, connection, seq, message);
                case "todo" -> todo(room, connection, seq, message);
                case "mood" -> mood(room, connection, seq, message);
                case "ranking" -> ranking(room, connection, seq, message);
                case "wheel" -> wheel(room, connection, seq, message);
                case "poll" -> poll(room, connection, seq, message);
                case "inbox" -> inbox(room, connection, seq, message);
                case "breakout" -> breakout(room, connection, seq, message);
                case "ping" -> send(connection, message("pong").put("now", this.clock.millis()));
                default -> refuse(connection, seq, "invalid_message");
            }
        }
        catch (Refused refused) {
            refuse(connection, seq, refused.code());
        }
    }

    private void put(Room room, Connection connection, Long seq, JsonNode list) {
        requireEditor(connection);
        if (list == null || !list.isArray() || list.isEmpty() || list.size() > MAX_BATCH) {
            throw new Refused("invalid_message");
        }
        List<Incoming> incoming = new ArrayList<>();
        for (int i = 0; i < list.size(); i++) {
            incoming.add(ElementCheck.check(list.get(i)));
        }
        requireOwnFiles(room.boardId, incoming);
        synchronized (room) {
            store(room, connection.accountId, connection.id, seq, connection, incoming);
        }
    }

    /**
     * Elements show only images and play only video files that were uploaded for
     * their own board. @throws Refused {@code invalid_element} otherwise
     */
    private void requireOwnFiles(UUID boardId, List<Incoming> incoming) {
        Set<UUID> images = new HashSet<>();
        Set<UUID> videos = new HashSet<>();
        for (Incoming element : incoming) {
            UUID image = ElementCheck.imageOf(element);
            if (image != null) {
                images.add(image);
            }
            UUID video = ElementCheck.videoFileOf(element);
            if (video != null) {
                videos.add(video);
            }
        }
        if (!images.isEmpty() && !this.images.foreign(boardId, images).isEmpty()) {
            throw new Refused("invalid_element");
        }
        if (!videos.isEmpty() && !this.videoFiles.foreign(boardId, videos).isEmpty()) {
            throw new Refused("invalid_element");
        }
    }

    /**
     * Stores elements and tells everybody, for a browser or another sender. The
     * room's lock is held.
     * @param by who the others are told made the change
     * @param sender the connection that is told in any case, or null
     */
    private List<Element> store(Room room, UUID accountId, String by, Long seq, Connection sender,
            List<Incoming> incoming) {
        long added = incoming.stream().map(Incoming::id).distinct().filter((id) -> !room.live.contains(id)).count();
        if (room.live.size() + added > MAX_ELEMENTS) {
            throw new Refused("too_many_elements");
        }
        Set<UUID> arriving = new HashSet<>();
        incoming.forEach((element) -> {
            if (!room.live.contains(element.id())) {
                arriving.add(element.id());
            }
        });
        // While videos are switched off, no video comes onto the board; those on it can still be changed.
        if (incoming.stream().anyMatch((element) -> element.type().equals("video") && arriving.contains(element.id()))
                && !this.instanceSettings.videosEnabled()) {
            throw new Refused("videos_off");
        }
        incoming = keepTodoEntries(room, incoming);
        incoming = keepWheelSpins(room, incoming);
        incoming = keepMoodVotes(room, incoming);
        incoming = keepRankings(room, incoming);
        incoming = keepPollVotes(room, incoming);
        requireUnlocked(room, incoming);
        List<UUID> unsettled = unsettledTimers(room, incoming);
        List<UUID> stoppedVideos = unsettledVideos(room, incoming);
        // Placing, moving or changing only anonymous voting dots names nobody in the history.
        boolean anonymous = incoming.stream()
            .allMatch((element) -> ElementCheck.anonymousDot(element.type(), element.data()));
        List<Element> stored = this.elements.put(room.boardId, anonymous ? null : accountId,
                sender != null && !anonymous ? sender.guestName() : null, incoming);
        copyReactions(room, incoming, stored);
        stored.forEach((element) -> room.live.add(element.id()));
        changed(room, accountId, by, seq, sender, stored);
        resetElementTimers(room, unsettled);
        stopVideos(room, stoppedVideos);
        // A note that comes onto the board, new or restored, brings its reactions.
        arriving.retainAll(stored.stream().map(Element::id).toList());
        List<ElementReactions.Reaction> brought = this.reactions.of(room.boardId, arriving);
        if (!brought.isEmpty()) {
            sendToAll(room, reactions(by, null, brought));
        }
        // And its comments.
        List<ElementComments.Comment> broughtComments = this.comments.of(room.boardId, arriving);
        if (!broughtComments.isEmpty()) {
            sendToAll(room, comments(by, null, List.copyOf(arriving), broughtComments));
        }
        // And a parking lot brings the people parked in it.
        List<ElementParkings.Lot> lots = this.parkings.of(room.boardId, arriving)
            .stream()
            .filter((lot) -> !lot.people().isEmpty())
            .toList();
        if (!lots.isEmpty()) {
            sendToAll(room, parking(by, null, lots));
        }
        return stored;
    }

    /**
     * Refuses the whole change when it would change a locked element in a way
     * that a lock stops; see {@link LockCheck}. Then nothing of it is stored,
     * and the browser takes the board as it is.
     */
    private void requireUnlocked(Room room, List<Incoming> incoming) {
        List<UUID> changing = incoming.stream().map(Incoming::id).filter(room.live::contains).distinct().toList();
        Map<UUID, Element> locked = new HashMap<>();
        for (Element element : this.elements.liveOf(room.boardId, changing)) {
            if (LockCheck.locked(element)) {
                locked.put(element.id(), element);
            }
        }
        for (Incoming element : incoming) {
            Element stored = locked.get(element.id());
            if (stored != null && !LockCheck.allowed(stored, element)) {
                throw new Refused("locked");
            }
        }
    }

    /**
     * Elements as they are during somebody's gesture: passed on to the others,
     * not stored. The stored change follows when the gesture ends. Only
     * elements that are on the board are passed on, and nothing at all from a
     * viewer; neither is refused, since a lost move does no harm.
     */
    private void move(Room room, Connection connection, JsonNode list) {
        if (!connection.role.atLeast(Role.EDITOR)) {
            return;
        }
        if (list == null || !list.isArray() || list.isEmpty() || list.size() > MAX_BATCH) {
            throw new Refused("invalid_message");
        }
        List<Incoming> incoming = new ArrayList<>();
        for (int i = 0; i < list.size(); i++) {
            incoming.add(ElementCheck.check(list.get(i)));
        }
        requireOwnFiles(room.boardId, incoming);
        ObjectNode message = message("move").put("by", connection.id);
        ArrayNode elements = message.putArray("elements");
        synchronized (room) {
            for (Incoming element : incoming) {
                if (room.live.contains(element.id())) {
                    ObjectNode node = elements.addObject()
                        .put("id", element.id().toString())
                        .put("type", element.type())
                        .put("z", element.z());
                    node.set("data", element.data());
                }
            }
        }
        if (!elements.isEmpty()) {
            sendToOthers(room, connection, message);
        }
    }

    /**
     * A to-do list on the board that is stored again as a whole keeps the
     * entries it has: they change only one at a time, through {@code todo}, so
     * that a move or a new colour never takes back somebody's tick. A new list
     * and one brought back keep the entries sent.
     */
    private List<Incoming> keepTodoEntries(Room room, List<Incoming> incoming) {
        List<Incoming> kept = new ArrayList<>(incoming.size());
        for (Incoming element : incoming) {
            if (element.type().equals("todo") && !element.restore() && room.live.contains(element.id())) {
                Element stored = this.elements.find(room.boardId, element.id());
                if (stored != null && stored.type().equals("todo")) {
                    ObjectNode data = element.data().deepCopy();
                    data.set("entries", stored.data().get("entries").deepCopy());
                    element = new Incoming(element.id(), element.type(), element.z(), data, false, element.copyOf());
                }
            }
            kept.add(element);
        }
        return kept;
    }

    /**
     * Changes one entry of a to-do list: adds, writes, ticks, removes or moves
     * it. Editors and the owner may. The change is made to the list as it is
     * stored, so that changes of different entries by different people all take
     * effect. A change of a list or an entry that is gone changes nothing; the
     * sender is told the list as it is.
     */
    private void todo(Room room, Connection connection, Long seq, JsonNode message) {
        requireEditor(connection);
        UUID elementId;
        try {
            elementId = UUID.fromString(string(message.get("element")));
        }
        catch (IllegalArgumentException ex) {
            throw new Refused("invalid_todo");
        }
        synchronized (room) {
            Element stored = room.live.contains(elementId) ? this.elements.find(room.boardId, elementId) : null;
            if (stored == null || !stored.type().equals("todo")) {
                if (stored != null) {
                    throw new Refused("invalid_todo");
                }
                changed(room, connection, seq, List.of());
                return;
            }
            // A locked list can still be ticked, but not written.
            if (LockCheck.locked(stored) && !"done".equals(message.path("op").path("op").asString(null))) {
                throw new Refused("locked");
            }
            ObjectNode data = TodoChanges.apply(stored.data(), message.get("op"));
            if (data == null) {
                send(connection, elementsMessage(connection.id, seq, List.of(stored)));
                return;
            }
            List<Element> changed = this.elements.put(room.boardId, connection.accountId, connection.guestName(),
                    List.of(new Incoming(stored.id(), stored.type(), stored.z(), data, false, null)));
            changed(room, connection, seq, changed);
        }
    }

    /**
     * A mood meter on the board that is stored again as a whole keeps the
     * sliders it has: they change only one at a time, through {@code mood}, so
     * that a move never takes back somebody's answer. A new meter, such as a
     * copy, starts without sliders; one brought back keeps those sent.
     */
    private List<Incoming> keepMoodVotes(Room room, List<Incoming> incoming) {
        List<Incoming> kept = new ArrayList<>(incoming.size());
        for (Incoming element : incoming) {
            if (element.type().equals("mood") && !element.restore()) {
                ObjectNode data = element.data().deepCopy();
                Element stored = room.live.contains(element.id()) ? this.elements.find(room.boardId, element.id())
                        : null;
                if (stored != null && stored.type().equals("mood")) {
                    data.set("votes", stored.data().path("votes").deepCopy());
                }
                else if (!room.live.contains(element.id())) {
                    data.putArray("votes");
                }
                element = new Incoming(element.id(), element.type(), element.z(), data, false, element.copyOf());
            }
            kept.add(element);
        }
        return kept;
    }

    /**
     * A poll on the board that is stored again as a whole keeps the votes it
     * has, as far as they fit its answers: votes change only one at a time,
     * through {@code poll}. A new poll, such as a copy, starts without votes;
     * one brought back keeps those sent.
     */
    private List<Incoming> keepPollVotes(Room room, List<Incoming> incoming) {
        List<Incoming> kept = new ArrayList<>(incoming.size());
        for (Incoming element : incoming) {
            if (element.type().equals("poll") && !element.restore()) {
                ObjectNode data = element.data().deepCopy();
                Element stored = room.live.contains(element.id()) ? this.elements.find(room.boardId, element.id())
                        : null;
                if (stored != null && stored.type().equals("poll")) {
                    data.set("votes", PollVotes.fitting(data, stored.data().path("votes")));
                }
                else if (!room.live.contains(element.id())) {
                    data.putArray("votes");
                }
                element = new Incoming(element.id(), element.type(), element.z(), data, false, element.copyOf());
            }
            kept.add(element);
        }
        return kept;
    }

    /**
     * Votes on a poll, takes one's vote back, or takes all votes back (#386).
     * Editors may, guests who may edit too. The key of the sender's vote is
     * computed here, as for mood meters. A closed poll takes no votes; a locked
     * one takes votes but is not cleared. On an anonymous poll the history
     * names nobody.
     */
    private void poll(Room room, Connection connection, Long seq, JsonNode message) {
        requireEditor(connection);
        UUID elementId;
        try {
            elementId = UUID.fromString(string(message.get("element")));
        }
        catch (IllegalArgumentException ex) {
            throw new Refused("invalid_poll");
        }
        String key = MoodVotes.key(voterOf(connection), elementId);
        synchronized (room) {
            Element stored = room.live.contains(elementId) ? this.elements.find(room.boardId, elementId) : null;
            if (stored == null || !stored.type().equals("poll")) {
                if (stored != null) {
                    throw new Refused("invalid_poll");
                }
                changed(room, connection, seq, List.of());
                return;
            }
            if (LockCheck.locked(stored) && "clear".equals(message.path("op").path("op").asString(null))) {
                throw new Refused("locked");
            }
            ObjectNode data = PollVotes.apply(stored.data(), message.get("op"), key, connection.name);
            if (data == null) {
                send(connection, elementsMessage(connection.id, seq, List.of(stored)));
                return;
            }
            boolean anonymous = ElementCheck.anonymousPoll(stored.type(), stored.data());
            List<Element> changed = this.elements.put(room.boardId, anonymous ? null : connection.accountId,
                    anonymous ? null : connection.guestName(),
                    List.of(new Incoming(stored.id(), stored.type(), stored.z(), data, false, null)));
            changed(room, connection, seq, changed);
        }
    }

    /**
     * A wheel of fortune on the board that is stored again as a whole keeps its
     * last spin and the entries taken out: only the server spins. A new wheel,
     * such as a copy, starts without them; one brought back keeps those sent.
     */
    private List<Incoming> keepWheelSpins(Room room, List<Incoming> incoming) {
        List<Incoming> kept = new ArrayList<>(incoming.size());
        for (Incoming element : incoming) {
            if (element.type().equals("wheel") && !element.restore()) {
                ObjectNode data = element.data().deepCopy();
                data.remove("spin");
                data.remove("out");
                Element stored = room.live.contains(element.id()) ? this.elements.find(room.boardId, element.id())
                        : null;
                if (stored != null && stored.type().equals("wheel")) {
                    for (String field : List.of("spin", "out")) {
                        if (stored.data().has(field)) {
                            data.set(field, stored.data().get(field).deepCopy());
                        }
                    }
                }
                element = new Incoming(element.id(), element.type(), element.z(), data, false, element.copyOf());
            }
            kept.add(element);
        }
        return kept;
    }

    /**
     * Spins a wheel of fortune, or brings its entries back (#388). Editors may,
     * guests who may edit too, also on a locked wheel. The server picks; a spin
     * while the last one turns, or without entries left, changes nothing.
     */
    private void wheel(Room room, Connection connection, Long seq, JsonNode message) {
        requireEditor(connection);
        UUID elementId;
        try {
            elementId = UUID.fromString(string(message.get("element")));
        }
        catch (IllegalArgumentException ex) {
            throw new Refused("invalid_wheel");
        }
        synchronized (room) {
            Element stored = room.live.contains(elementId) ? this.elements.find(room.boardId, elementId) : null;
            if (stored == null || !stored.type().equals("wheel")) {
                if (stored != null) {
                    throw new Refused("invalid_wheel");
                }
                changed(room, connection, seq, List.of());
                return;
            }
            ObjectNode data = WheelSpins.apply(stored.data(), message.get("op"), this.clock.millis(), this.random);
            if (data == null) {
                send(connection, elementsMessage(connection.id, seq, List.of(stored)));
                return;
            }
            List<Element> changed = this.elements.put(room.boardId, connection.accountId, connection.guestName(),
                    List.of(new Incoming(stored.id(), stored.type(), stored.z(), data, false, null)));
            changed(room, connection, seq, changed);
        }
    }

    /** The secret the keys of sliders are derived from, read once. */
    private volatile byte[] moodSecret;

    /** The voter value of the person of a connection: only their own browsers get it. */
    private String voterOf(Connection connection) {
        byte[] secret = this.moodSecret;
        if (secret == null) {
            secret = this.instanceSettings.moodSecret();
            this.moodSecret = secret;
        }
        return MoodVotes.voter(secret, connection.person());
    }

    /**
     * Sets, takes back or clears sliders of a mood meter (#323). Editors may,
     * guests who may edit too. The key of the sender's slider is computed here,
     * so nobody moves another person's slider. A locked meter still takes
     * answers, but is not cleared. On an anonymous meter the history names
     * nobody.
     */
    private void mood(Room room, Connection connection, Long seq, JsonNode message) {
        requireEditor(connection);
        UUID elementId;
        try {
            elementId = UUID.fromString(string(message.get("element")));
        }
        catch (IllegalArgumentException ex) {
            throw new Refused("invalid_mood");
        }
        String key = MoodVotes.key(voterOf(connection), elementId);
        synchronized (room) {
            Element stored = room.live.contains(elementId) ? this.elements.find(room.boardId, elementId) : null;
            if (stored == null || !stored.type().equals("mood")) {
                if (stored != null) {
                    throw new Refused("invalid_mood");
                }
                changed(room, connection, seq, List.of());
                return;
            }
            if (LockCheck.locked(stored) && "clear".equals(message.path("op").path("op").asString(null))) {
                throw new Refused("locked");
            }
            ObjectNode data = MoodVotes.apply(stored.data(), message.get("op"), key, connection.name);
            if (data == null) {
                send(connection, elementsMessage(connection.id, seq, List.of(stored)));
                return;
            }
            boolean anonymous = ElementCheck.anonymousMood(stored.type(), stored.data());
            List<Element> changed = this.elements.put(room.boardId, anonymous ? null : connection.accountId,
                    anonymous ? null : connection.guestName(),
                    List.of(new Incoming(stored.id(), stored.type(), stored.z(), data, false, null)));
            changed(room, connection, seq, changed);
        }
    }

    /**
     * A ranking on the board that is stored again as a whole keeps the entries
     * and own orders it has: they change only through {@code ranking}, so that a
     * move or a new colour never takes back somebody's sorting. A new ranking,
     * such as a copy, keeps the entries sent but starts without own orders; one
     * brought back keeps what was sent.
     */
    private List<Incoming> keepRankings(Room room, List<Incoming> incoming) {
        List<Incoming> kept = new ArrayList<>(incoming.size());
        for (Incoming element : incoming) {
            if (element.type().equals("ranking") && !element.restore()) {
                ObjectNode data = element.data().deepCopy();
                Element stored = room.live.contains(element.id()) ? this.elements.find(room.boardId, element.id())
                        : null;
                if (stored != null && stored.type().equals("ranking")) {
                    data.set("entries", stored.data().path("entries").deepCopy());
                    data.set("ranks", stored.data().path("ranks").deepCopy());
                }
                else if (!room.live.contains(element.id())) {
                    data.putArray("ranks");
                }
                element = new Incoming(element.id(), element.type(), element.z(), data, false, element.copyOf());
            }
            kept.add(element);
        }
        return kept;
    }

    /**
     * Changes a ranking (#391): an entry of its shared list, the sender's own
     * order, or all own orders. Editors may, guests who may edit too. A frozen
     * ranking takes no change; a locked one is still sorted, but not written or
     * cleared. The key of the sender's order is computed here, as for mood
     * meters. On an anonymous ranking, own orders are recorded without a person.
     */
    private void ranking(Room room, Connection connection, Long seq, JsonNode message) {
        requireEditor(connection);
        UUID elementId;
        try {
            elementId = UUID.fromString(string(message.get("element")));
        }
        catch (IllegalArgumentException ex) {
            throw new Refused("invalid_ranking");
        }
        String key = MoodVotes.key(voterOf(connection), elementId);
        synchronized (room) {
            Element stored = room.live.contains(elementId) ? this.elements.find(room.boardId, elementId) : null;
            if (stored == null || !stored.type().equals("ranking")) {
                if (stored != null) {
                    throw new Refused("invalid_ranking");
                }
                changed(room, connection, seq, List.of());
                return;
            }
            JsonNode op = message.get("op");
            if (stored.data().path("frozen").asBoolean(false)) {
                throw new Refused("frozen");
            }
            if (LockCheck.locked(stored) && !RankingChanges.sorts(op)) {
                throw new Refused("locked");
            }
            ObjectNode data = RankingChanges.apply(stored.data(), op, key, connection.name);
            if (data == null) {
                send(connection, elementsMessage(connection.id, seq, List.of(stored)));
                return;
            }
            boolean anonymous = ElementCheck.anonymousRanking(stored.type(), stored.data())
                    && RankingChanges.ownOrder(op);
            List<Element> changed = this.elements.put(room.boardId, anonymous ? null : connection.accountId,
                    anonymous ? null : connection.guestName(),
                    List.of(new Incoming(stored.id(), stored.type(), stored.z(), data, false, null)));
            changed(room, connection, seq, changed);
        }
    }

    /** A new note that was duplicated from a note on the board gets the reactions of that note. */
    private void copyReactions(Room room, List<Incoming> incoming, List<Element> stored) {
        Set<UUID> created = new HashSet<>();
        stored.forEach((element) -> {
            if (element.version() == 1) {
                created.add(element.id());
            }
        });
        Map<UUID, UUID> copies = new HashMap<>();
        for (Incoming element : incoming) {
            UUID source = element.copyOf();
            if (source != null && created.contains(element.id()) && room.live.contains(source)) {
                copies.put(element.id(), source);
            }
        }
        if (copies.isEmpty()) {
            return;
        }
        Set<UUID> notes = this.elements.notesOf(room.boardId, new HashSet<>(copies.values()));
        copies.forEach((copy, source) -> {
            if (notes.contains(source)) {
                this.reactions.copy(room.boardId, source, copy);
            }
        });
    }

    /**
     * Gives or takes back one's own reaction to a note. Every role may do this,
     * guests too (#308).
     * The answer is the complete list of people behind that emoji on that note,
     * so that a browser that missed a message still ends right.
     */
    private void react(Room room, Connection connection, Long seq, JsonNode message) {
        UUID elementId;
        try {
            elementId = UUID.fromString(string(message.get("element")));
        }
        catch (IllegalArgumentException ex) {
            throw new Refused("invalid_reaction");
        }
        String emoji = string(message.get("emoji"));
        JsonNode on = message.get("on");
        if (!ElementReactions.known(emoji) || on == null || !on.isBoolean()) {
            throw new Refused("invalid_reaction");
        }
        synchronized (room) {
            if (!room.live.contains(elementId)) {
                // Deleted at the same moment, or never there: nothing is stored, and the sender learns it is handled.
                send(connection, reactions(connection.id, seq, List.of(new ElementReactions.Reaction(elementId, emoji,
                        List.of()))));
                return;
            }
            if (!"note".equals(this.elements.typeOf(room.boardId, elementId))) {
                throw new Refused("invalid_reaction");
            }
            if (on.booleanValue() && this.reactions.full(room.boardId, elementId, emoji)) {
                throw new Refused("too_many_reactions");
            }
            boolean changed = connection.guest()
                    ? this.reactions.setForGuest(room.boardId, elementId, emoji, connection.guestId,
                            connection.name, on.booleanValue())
                    : this.reactions.set(room.boardId, elementId, emoji, connection.accountId, on.booleanValue());
            ObjectNode answer = reactions(connection.id, seq, List.of(this.reactions.of(room.boardId, elementId, emoji)));
            if (changed) {
                sendToAll(room, answer);
            }
            else {
                send(connection, answer);
            }
        }
    }

    /**
     * Adds a comment to an element. Every role may do this; lines and pen
     * strokes take no comments. The answer is the complete list of comments on
     * the element, so that a browser that missed a message still ends right.
     * A comment whose id is stored already is not added again.
     */
    private void comment(Room room, Connection connection, Long seq, JsonNode message) {
        UUID elementId;
        UUID id;
        try {
            elementId = UUID.fromString(string(message.get("element")));
            id = UUID.fromString(string(message.get("id")));
        }
        catch (IllegalArgumentException ex) {
            throw new Refused("invalid_comment");
        }
        String text = string(message.get("text")).strip();
        if (text.isEmpty() || text.length() > ElementComments.MAX_LENGTH) {
            throw new Refused("invalid_comment");
        }
        synchronized (room) {
            if (!room.live.contains(elementId)) {
                // Deleted at the same moment, or never there: nothing is stored.
                send(connection, comments(connection.id, seq, List.of(elementId), List.of()));
                return;
            }
            String type = this.elements.typeOf(room.boardId, elementId);
            if ("line".equals(type) || "pen".equals(type)) {
                throw new Refused("invalid_comment");
            }
            if (this.comments.count(room.boardId, elementId) >= ElementComments.MAX_PER_ELEMENT) {
                throw new Refused("too_many_comments");
            }
            boolean added = this.comments.add(room.boardId, elementId, id, connection.accountId, text);
            ObjectNode answer = comments(connection.id, seq, List.of(elementId),
                    this.comments.on(room.boardId, elementId));
            if (added) {
                sendToAll(room, answer);
            }
            else {
                send(connection, answer);
            }
        }
    }

    /**
     * Deletes a comment: one's own, or any as the board's owner. Deleting one
     * that is gone changes nothing.
     */
    private void uncomment(Room room, Connection connection, Long seq, JsonNode message) {
        UUID id;
        try {
            id = UUID.fromString(string(message.get("id")));
        }
        catch (IllegalArgumentException ex) {
            throw new Refused("invalid_comment");
        }
        synchronized (room) {
            ElementComments.Comment comment = this.comments.find(room.boardId, id).orElse(null);
            if (comment == null) {
                send(connection, comments(connection.id, seq, List.of(), List.of()));
                return;
            }
            if (!comment.accountId().equals(connection.accountId) && connection.role != Role.OWNER) {
                throw new Refused("forbidden");
            }
            this.comments.delete(room.boardId, id);
            sendToAll(room, comments(connection.id, seq, List.of(comment.elementId()),
                    this.comments.on(room.boardId, comment.elementId())));
        }
    }

    /** At most this many chat messages per connection within {@link #CHAT_WINDOW}. */
    static final int CHAT_LIMIT = 10;

    static final Duration CHAT_WINDOW = Duration.ofSeconds(10);

    /**
     * Writes a message in the chat of the board (#241). Everybody on the board may
     * do this, viewers and guests too. A message whose id is stored already is not
     * added again: the sender gets it back, nobody else.
     */
    private void chat(Room room, Connection connection, Long seq, JsonNode message) {
        UUID id = uuid(message.get("id"));
        String text = string(message.get("text")).strip();
        if (id == null || text.isEmpty() || text.length() > BoardChat.MAX_LENGTH) {
            throw new Refused("invalid_chat");
        }
        long now = this.clock.millis();
        synchronized (connection.chatSentAt) {
            while (!connection.chatSentAt.isEmpty()
                    && connection.chatSentAt.peekFirst() <= now - CHAT_WINDOW.toMillis()) {
                connection.chatSentAt.pollFirst();
            }
            if (connection.chatSentAt.size() >= CHAT_LIMIT) {
                throw new Refused("chat_too_fast");
            }
            connection.chatSentAt.addLast(now);
        }
        synchronized (room) {
            boolean added = this.chat.add(room.boardId, id, connection.accountId, connection.guestId,
                    connection.guestName(), text);
            BoardChat.Message stored = this.chat.find(room.boardId, id).orElse(null);
            ObjectNode answer = message("chat").put("by", connection.id);
            if (seq != null) {
                answer.put("seq", seq);
            }
            ArrayNode list = answer.putArray("messages");
            if (stored != null) {
                putChatMessage(list.addObject(), stored);
            }
            if (added) {
                sendToAll(room, answer);
            }
            else {
                send(connection, answer);
            }
        }
    }

    /**
     * Deletes a chat message: one's own, or any as the board's owner. Deleting
     * one that is gone changes nothing.
     */
    private void unchat(Room room, Connection connection, Long seq, JsonNode message) {
        UUID id = uuid(message.get("id"));
        if (id == null) {
            throw new Refused("invalid_chat");
        }
        synchronized (room) {
            ObjectNode answer = message("unchatted").put("by", connection.id).put("id", id.toString());
            if (seq != null) {
                answer.put("seq", seq);
            }
            BoardChat.Message stored = this.chat.find(room.boardId, id).orElse(null);
            if (stored == null) {
                send(connection, answer);
                return;
            }
            if (!stored.by(connection.person()) && connection.role != Role.OWNER) {
                throw new Refused("forbidden");
            }
            this.chat.delete(room.boardId, id);
            sendToAll(room, answer);
        }
    }

    /** A page of the chat for the sender: the newest messages, or those before a given one. */
    private void chatMore(Room room, Connection connection, Long seq, JsonNode message) {
        UUID before = null;
        JsonNode given = message.get("before");
        if (given != null && !given.isNull()) {
            before = uuid(given);
            if (before == null) {
                throw new Refused("invalid_chat");
            }
        }
        BoardChat.Page page = this.chat.before(room.boardId, before);
        ObjectNode answer = message("chat_page");
        if (seq != null) {
            answer.put("seq", seq);
        }
        if (before != null) {
            answer.put("before", before.toString());
        }
        else {
            answer.putNull("before");
        }
        answer.put("more", page.more());
        ArrayNode list = answer.putArray("messages");
        page.messages().forEach((stored) -> putChatMessage(list.addObject(), stored));
        send(connection, answer);
    }

    /** How many messages others wrote after a time the sender gives, in the server's milliseconds. */
    private void chatUnread(Room room, Connection connection, Long seq, JsonNode message) {
        JsonNode after = message.get("after");
        if (after == null || !after.isIntegralNumber()) {
            throw new Refused("invalid_chat");
        }
        int count = this.chat.unread(room.boardId, connection.person(), Instant.ofEpochMilli(after.longValue()));
        ObjectNode answer = message("chat_unread").put("count", count);
        if (seq != null) {
            answer.put("seq", seq);
        }
        send(connection, answer);
    }

    private static ObjectNode putChatMessage(ObjectNode node, BoardChat.Message message) {
        UUID writer = message.accountId() != null ? message.accountId() : message.guestId();
        return node.put("id", message.id().toString())
            .put("writer", writer == null ? null : writer.toString())
            .put("name", message.name())
            .put("guest", message.guest())
            .put("text", message.text())
            .put("at", message.createdAt().toEpochMilli());
    }

    /**
     * Parks the sender's cursor in a parking lot, taking it out of any other lot
     * of the board, or takes it out again. Every role may do this. The answer is
     * the complete list of people in each lot that changed, so that a browser
     * that missed a message still ends right.
     */
    private void park(Room room, Connection connection, Long seq, JsonNode message) {
        UUID elementId = lotId(message);
        JsonNode on = message.get("on");
        if (on == null || !on.isBoolean()) {
            throw new Refused("invalid_parking");
        }
        synchronized (room) {
            if (!liveLot(room, connection, seq, elementId)) {
                return;
            }
            List<UUID> changed = new ArrayList<>();
            if (on.booleanValue()) {
                UUID before = this.parkings.lotOf(room.boardId, connection.accountId);
                if (!elementId.equals(before)) {
                    this.parkings.park(room.boardId, elementId, connection.accountId);
                    if (before != null && room.live.contains(before)) {
                        changed.add(before);
                    }
                    changed.add(elementId);
                }
            }
            else if (this.parkings.unpark(room.boardId, elementId, connection.accountId)) {
                changed.add(elementId);
            }
            answerParking(room, connection, seq, elementId, changed);
        }
    }

    /** Takes everybody out of a parking lot. Editors and the owner may. */
    private void unparkAll(Room room, Connection connection, Long seq, JsonNode message) {
        requireEditor(connection);
        UUID elementId = lotId(message);
        synchronized (room) {
            if (!liveLot(room, connection, seq, elementId)) {
                return;
            }
            boolean emptied = this.parkings.empty(room.boardId, elementId);
            answerParking(room, connection, seq, elementId, emptied ? List.of(elementId) : List.of());
        }
    }

    private static UUID lotId(JsonNode message) {
        try {
            return UUID.fromString(string(message.get("element")));
        }
        catch (IllegalArgumentException ex) {
            throw new Refused("invalid_parking");
        }
    }

    /**
     * Whether the element is a parking lot on the board. One that was deleted at
     * the same moment, or never there, is answered with an empty lot and nothing
     * is stored; any other element is refused.
     */
    private boolean liveLot(Room room, Connection connection, Long seq, UUID elementId) {
        if (!room.live.contains(elementId)) {
            send(connection, parking(connection.id, seq, List.of(new ElementParkings.Lot(elementId, List.of()))));
            return false;
        }
        if (!"parking".equals(this.elements.typeOf(room.boardId, elementId))) {
            throw new Refused("invalid_parking");
        }
        return true;
    }

    /** Tells everybody about the lots that changed, or only the sender about the lot it named if none did. */
    private void answerParking(Room room, Connection connection, Long seq, UUID named, List<UUID> changed) {
        if (changed.isEmpty()) {
            send(connection, parking(connection.id, seq, this.parkings.of(room.boardId, List.of(named))));
        }
        else {
            sendToAll(room, parking(connection.id, seq, this.parkings.of(room.boardId, changed)));
        }
    }

    /**
     * Starts, pauses, resumes, lengthens or stops the board's timer. Editors and
     * the owner may. A command for a timer that is not the current one any more
     * changes nothing; the sender is told the current one.
     */
    private void timer(Room room, Connection connection, Long seq, JsonNode message) {
        requireEditor(connection);
        if (message.has("element")) {
            elementTimer(room, connection, seq, message);
            return;
        }
        String action = string(message.get("action"));
        synchronized (room) {
            Instant now = this.clock.instant();
            BoardTimer current = room.timer;
            if (current != null && current.forgotten(now)) {
                current = null;
            }
            if ("start".equals(action)) {
                JsonNode seconds = message.get("seconds");
                if (seconds == null || !seconds.isIntegralNumber()) {
                    throw new Refused("invalid_timer");
                }
                if (current != null) {
                    refuse(connection, seq, "timer_exists");
                    send(connection, timerMessage(room, null, null, now));
                    return;
                }
                Countdown countdown;
                try {
                    countdown = Countdown.start(Duration.ofSeconds(seconds.longValue()), now);
                }
                catch (IllegalArgumentException | ArithmeticException ex) {
                    throw new Refused("invalid_timer");
                }
                setTimer(room, new BoardTimer(countdown, connection.accountId, connection.name));
                sendToAll(room, timerMessage(room, connection, seq, now));
                return;
            }
            if (!Set.of("pause", "resume", "add", "stop").contains(action)) {
                throw new Refused("invalid_timer");
            }
            UUID run;
            try {
                run = UUID.fromString(string(message.get("run")));
            }
            catch (IllegalArgumentException ex) {
                throw new Refused("invalid_timer");
            }
            if (current == null || !current.countdown().run().equals(run)) {
                send(connection, timerMessage(room, connection, seq, now));
                return;
            }
            Countdown countdown = current.countdown();
            switch (action) {
                case "stop" -> setTimer(room, null);
                case "pause" -> setTimer(room, current.with(countdown.pause(now)));
                case "resume" -> setTimer(room, current.with(countdown.resume(now)));
                default -> {
                    try {
                        setTimer(room, current.with(countdown.add(Duration.ofMinutes(1), now)));
                    }
                    catch (IllegalArgumentException ex) {
                        throw new Refused("invalid_timer");
                    }
                }
            }
            sendToAll(room, timerMessage(room, connection, seq, now));
        }
    }

    /**
     * Starts, pauses, resumes, lengthens or resets a timer element. Editors and
     * the owner may. The command names the run its sender saw, or null for a
     * timer that was reset; a command for another run changes nothing and the
     * sender is told how the timer runs now. A start takes mode and set time
     * from the element as it is stored.
     */
    private void elementTimer(Room room, Connection connection, Long seq, JsonNode message) {
        UUID element = uuid(message.get("element"));
        String action = string(message.get("action"));
        if (element == null || !Set.of("start", "pause", "resume", "reset", "add").contains(action)) {
            throw new Refused("invalid_timer");
        }
        JsonNode runNode = message.get("run");
        UUID seen = runNode == null || runNode.isNull() ? null : uuid(runNode);
        if (seen == null && runNode != null && !runNode.isNull()) {
            throw new Refused("invalid_timer");
        }
        synchronized (room) {
            if (!room.live.contains(element)) {
                throw new Refused("invalid_timer");
            }
            List<Element> found = this.elements.liveOf(room.boardId, List.of(element));
            if (found.isEmpty() || !"timer".equals(found.getFirst().type())) {
                throw new Refused("invalid_timer");
            }
            Instant now = this.clock.instant();
            ElementTimer current = room.elementTimers.get(element);
            UUID currentRun = current != null ? current.run() : null;
            // A start is meant for a timer that was reset or has ended; anything else is for the run the sender saw.
            boolean startable = current == null || current.ended(now);
            boolean stale = "start".equals(action) ? !startable || !Objects.equals(seen, currentRun)
                    : current == null || !current.run().equals(seen);
            if (stale) {
                send(connection, elementTimerMessage(room, element, connection, seq, now));
                return;
            }
            ElementTimer next;
            try {
                next = switch (action) {
                    case "start" -> start(element, found.getFirst().data(), now);
                    case "reset" -> null;
                    case "pause" -> current.countdown() != null ? ElementTimer.of(element, current.countdown().pause(now))
                            : ElementTimer.of(element, current.stopwatch().pause(now));
                    case "resume" -> current.countdown() != null
                            ? ElementTimer.of(element, current.countdown().resume(now))
                            : ElementTimer.of(element, current.stopwatch().resume(now));
                    default -> {
                        if (current.countdown() == null) {
                            throw new Refused("invalid_timer");
                        }
                        yield ElementTimer.of(element, current.countdown().add(Duration.ofMinutes(1), now));
                    }
                };
            }
            catch (IllegalArgumentException ex) {
                throw new Refused("invalid_timer");
            }
            setElementTimer(room, element, next);
            sendToAll(room, elementTimerMessage(room, element, connection, seq, now));
        }
    }

    /** A new run of a timer element, as its stored data says. */
    private static ElementTimer start(UUID element, JsonNode data, Instant now) {
        if ("stopwatch".equals(data.path("mode").asString(""))) {
            return ElementTimer.of(element, Stopwatch.start(now));
        }
        return ElementTimer.of(element, Countdown.start(Duration.ofSeconds(data.path("seconds").asLong(0)), now));
    }

    /** Stores how a timer element runs, or forgets it for null. The room's lock is held. */
    private void setElementTimer(Room room, UUID element, ElementTimer timer) {
        ElementTimer before = room.elementTimers.get(element);
        if (timer == null) {
            this.elementTimers.delete(room.boardId, List.of(element));
            room.elementTimers.remove(element);
        }
        else {
            this.elementTimers.save(room.boardId, timer);
            room.elementTimers.put(element, timer);
        }
        // A run that goes on, after "+1 min" on its end, has its end told again.
        if (before != null && (timer == null || !timer.ended(this.clock.instant()))) {
            room.elementEndsTold.remove(before.run());
        }
    }

    /**
     * The timer elements among these that run or are paused and whose mode or
     * set time changes with them, or that stop being timers. The room's lock is held.
     */
    private List<UUID> unsettledTimers(Room room, List<Incoming> incoming) {
        List<Incoming> running = incoming.stream().filter((element) -> room.elementTimers.containsKey(element.id()))
            .toList();
        if (running.isEmpty()) {
            return List.of();
        }
        Map<UUID, Element> stored = new HashMap<>();
        this.elements.liveOf(room.boardId, running.stream().map(Incoming::id).toList())
            .forEach((element) -> stored.put(element.id(), element));
        List<UUID> unsettled = new ArrayList<>();
        for (Incoming element : running) {
            Element before = stored.get(element.id());
            if (before == null || !"timer".equals(element.type())
                    || !before.data().path("mode").equals(element.data().path("mode"))
                    || before.data().path("seconds").asLong() != element.data().path("seconds").asLong()) {
                unsettled.add(element.id());
            }
        }
        return unsettled;
    }

    /** Resets these timer elements and tells everybody. The room's lock is held. */
    private void resetElementTimers(Room room, List<UUID> elements) {
        Instant now = this.clock.instant();
        for (UUID element : elements) {
            setElementTimer(room, element, null);
            sendToAll(room, elementTimerMessage(room, element, null, null, now));
        }
    }

    // ---- Videos played for everybody ------------------------------------------------

    /**
     * Plays, pauses or moves a video that is played for everybody. Editors and
     * the owner may. The position is the one the sender's player was at or is
     * to jump to: only browsers know where a video really is. It is no change
     * of the board.
     */
    private void video(Room room, Connection connection, Long seq, JsonNode message) {
        requireEditor(connection);
        UUID element = uuid(message.get("element"));
        String action = string(message.get("action"));
        JsonNode at = message.get("at");
        if (element == null || !Set.of("play", "pause", "seek").contains(action) || at == null || !at.isNumber()
                || !Double.isFinite(at.doubleValue())) {
            throw new Refused("invalid_video");
        }
        Duration position = Duration.ofMillis(Math.round(at.doubleValue()));
        synchronized (room) {
            if (!room.live.contains(element) || !this.instanceSettings.videosEnabled()) {
                throw new Refused("invalid_video");
            }
            List<Element> found = this.elements.liveOf(room.boardId, List.of(element));
            if (found.isEmpty() || !"video".equals(found.getFirst().type())
                    || !found.getFirst().data().path("together").asBoolean(false)) {
                throw new Refused("invalid_video");
            }
            Instant now = this.clock.instant();
            Playback current = room.videos.getOrDefault(element, Playback.paused(Duration.ZERO, now));
            Playback next = switch (action) {
                case "play" -> current.play(position, now);
                case "pause" -> current.pause(position, now);
                default -> current.seek(position, now);
            };
            room.videos.put(element, next);
            sendToAll(room, videoMessage(room, element, connection, seq, now));
        }
    }

    /**
     * The videos among these that are played for everybody and stop being so:
     * no longer a video, no longer played for everybody, or another video. The
     * room's lock is held.
     */
    private List<UUID> unsettledVideos(Room room, List<Incoming> incoming) {
        List<Incoming> playing = incoming.stream().filter((element) -> room.videos.containsKey(element.id())).toList();
        if (playing.isEmpty()) {
            return List.of();
        }
        Map<UUID, Element> stored = new HashMap<>();
        this.elements.liveOf(room.boardId, playing.stream().map(Incoming::id).toList())
            .forEach((element) -> stored.put(element.id(), element));
        List<UUID> unsettled = new ArrayList<>();
        for (Incoming element : playing) {
            Element before = stored.get(element.id());
            if (before == null || !"video".equals(element.type())
                    || !element.data().path("together").asBoolean(false)
                    || !before.data().path("provider").equals(element.data().path("provider"))
                    || !before.data().path("video").equals(element.data().path("video"))) {
                unsettled.add(element.id());
            }
        }
        return unsettled;
    }

    /** Forgets where these videos are and tells everybody that they do not play. The room's lock is held. */
    private void stopVideos(Room room, List<UUID> videos) {
        Instant now = this.clock.instant();
        for (UUID element : videos) {
            room.videos.remove(element);
            sendToAll(room, videoMessage(room, element, null, null, now));
        }
    }

    /** Where a video played for everybody is now, or that it does not play, with the server's time. */
    private static ObjectNode videoMessage(Room room, UUID element, Connection by, Long seq, Instant now) {
        ObjectNode message = message("elementVideo").put("element", element.toString());
        if (by != null) {
            message.put("by", by.id);
        }
        if (seq != null) {
            message.put("seq", seq);
        }
        message.put("now", now.toEpochMilli());
        return putPlayback(message, room.videos.get(element));
    }

    private static ObjectNode putPlayback(ObjectNode message, Playback playback) {
        if (playback == null) {
            message.putNull("playback");
            return message;
        }
        message.putObject("playback")
            .put("state", playback.state() == Playback.State.PLAYING ? "playing" : "paused")
            .put("positionMs", playback.position().toMillis())
            .put("since", playback.since().toEpochMilli());
        return message;
    }

    /** Stores the room's timer, or deletes it for null. The room's lock is held. */
    private void setTimer(Room room, BoardTimer timer) {
        if (timer == null) {
            this.timers.delete(room.boardId);
        }
        else {
            this.timers.save(room.boardId, timer);
        }
        room.timer = timer;
        // A timer that runs again, after "+1 min" on its end, has its end told again.
        if (timer == null || !timer.countdown().ended(this.clock.instant())) {
            room.endTold = null;
        }
    }

    /**
     * Every second: tells everybody on a board when its timer ran out, and
     * forgets a timer an hour after its end. Browsers count down by themselves;
     * this message reaches tabs in the background, whose own timers are slowed.
     */
    @Scheduled(fixedDelay = 1, timeUnit = TimeUnit.SECONDS)
    public void tellTimerEnds() {
        for (Room room : this.rooms.values()) {
            synchronized (room) {
                BoardTimer timer = room.timer;
                Instant now = this.clock.instant();
                if (!room.closed) {
                    tellElementTimerEnds(room, now);
                    closeEndedInboxes(room, now);
                    if (room.breakout != null && room.breakout.forgotten(now)) {
                        setBreakout(room, null);
                        sendToAll(room, breakoutMessage(room, null, null));
                    }
                }
                if (room.closed || timer == null || !timer.countdown().ended(now)) {
                    continue;
                }
                if (timer.forgotten(now)) {
                    setTimer(room, null);
                    sendToAll(room, timerMessage(room, null, null, now));
                }
                else if (!timer.countdown().run().equals(room.endTold)) {
                    room.endTold = timer.countdown().run();
                    sendToAll(room, timerMessage(room, null, null, now));
                }
            }
        }
    }

    /** Tells everybody of each timer element of the room that ran out since the last look. The lock is held. */
    private void tellElementTimerEnds(Room room, Instant now) {
        for (ElementTimer timer : List.copyOf(room.elementTimers.values())) {
            if (timer.ended(now) && room.elementEndsTold.add(timer.run())) {
                sendToAll(room, elementTimerMessage(room, timer.element(), null, null, now));
            }
        }
    }

    // ---- Breakout rooms (#270) ------------------------------------------------------------

    /**
     * A command of the breakout: place a person ({@code assign}), spread everybody
     * ({@code shuffle}), send them to their rooms ({@code start}) or bring them back
     * ({@code end}). Owner and editors only, never guests. Everybody is told the whole
     * breakout after each change.
     */
    private void breakout(Room room, Connection connection, Long seq, JsonNode message) {
        requireEditor(connection);
        String action = string(message.get("action"));
        if (action == null) {
            throw new Refused("invalid_breakout");
        }
        synchronized (room) {
            Instant now = this.clock.instant();
            Breakout current = room.breakout;
            if (current != null && current.forgotten(now)) {
                current = null;
            }
            switch (action) {
                case "assign" -> {
                    UUID person = uuid(message.get("person"));
                    JsonNode roomNode = message.get("room");
                    UUID target = roomNode == null || roomNode.isNull() ? null : uuid(roomNode);
                    if (person == null || (target == null && roomNode != null && !roomNode.isNull())) {
                        throw new Refused("invalid_breakout");
                    }
                    Breakout base = current != null ? current : Breakout.empty(now);
                    String name = nameOf(room, person);
                    if (name == null && base.members().containsKey(person)) {
                        name = base.members().get(person).name();
                    }
                    if (name == null) {
                        throw new Refused("invalid_breakout");
                    }
                    if (target != null) {
                        requireRoom(room, target);
                        if (!base.rooms().contains(target) && base.rooms().size() >= Breakout.MOST_ROOMS) {
                            throw new Refused("invalid_breakout");
                        }
                        if (!base.members().containsKey(person) && base.members().size() >= Breakout.MOST_MEMBERS) {
                            throw new Refused("invalid_breakout");
                        }
                    }
                    setBreakout(room, base.placed(person, name, target));
                }
                case "shuffle" -> {
                    List<UUID> rooms = roomsOf(room, message.get("rooms"));
                    Map<UUID, String> people = new LinkedHashMap<>();
                    room.connections.stream()
                        .filter((other) -> !other.person().equals(connection.person()))
                        .limit(Breakout.MOST_MEMBERS)
                        .forEach((other) -> people.putIfAbsent(other.person(), other.name));
                    Breakout base = current != null ? current : Breakout.empty(now);
                    setBreakout(room, base.shuffled(rooms, people, this.random));
                }
                case "start" -> {
                    JsonNode seconds = message.get("seconds");
                    if (seconds == null || !seconds.isIntegralNumber()
                            || !Breakout.SECONDS.contains(seconds.intValue())) {
                        throw new Refused("invalid_breakout");
                    }
                    List<UUID> rooms = message.has("rooms") ? roomsOf(room, message.get("rooms")) : null;
                    if (current != null && current.running()) {
                        refuse(connection, seq, "breakout_running");
                        send(connection, breakoutMessage(room, null, null));
                        return;
                    }
                    if (current == null || current.members().isEmpty()) {
                        throw new Refused("breakout_empty");
                    }
                    Breakout base = rooms != null ? current.withRooms(mergedRooms(rooms, current)) : current;
                    UUID run = null;
                    if (seconds.intValue() > 0) {
                        Countdown countdown = Countdown.start(Duration.ofSeconds(seconds.intValue()), now);
                        setTimer(room, new BoardTimer(countdown, connection.accountId, connection.name));
                        sendToAll(room, timerMessage(room, connection, null, now));
                        run = countdown.run();
                    }
                    setBreakout(room, base.started(connection.accountId, run, now));
                }
                case "end" -> {
                    ObjectNode view = viewOf(message.get("view"));
                    if (current == null) {
                        send(connection, breakoutMessage(room, connection, seq));
                        return;
                    }
                    if (current.timerRun() != null && room.timer != null
                            && room.timer.countdown().run().equals(current.timerRun())) {
                        setTimer(room, null);
                        sendToAll(room, timerMessage(room, connection, null, now));
                    }
                    setBreakout(room, null);
                    ObjectNode ended = breakoutMessage(room, connection, seq);
                    if (view != null) {
                        ended.set("back", view);
                    }
                    sendToAll(room, ended);
                    return;
                }
                default -> throw new Refused("invalid_breakout");
            }
            sendToAll(room, breakoutMessage(room, connection, seq));
        }
    }

    /** The rooms asked for, then those of the breakout that are still rooms, without doubles. */
    private static List<UUID> mergedRooms(List<UUID> asked, Breakout current) {
        List<UUID> rooms = new ArrayList<>(asked);
        current.members().values().stream().map(Breakout.Member::room).distinct().filter((id) -> !rooms.contains(id))
            .forEach(rooms::add);
        if (rooms.size() > Breakout.MOST_ROOMS) {
            throw new Refused("invalid_breakout");
        }
        return rooms;
    }

    /** One to {@link Breakout#MOST_ROOMS} room elements of the board, in the order given. */
    private List<UUID> roomsOf(Room room, JsonNode list) {
        if (list == null || !list.isArray() || list.isEmpty() || list.size() > Breakout.MOST_ROOMS) {
            throw new Refused("invalid_breakout");
        }
        List<UUID> rooms = new ArrayList<>();
        for (JsonNode item : list) {
            UUID id = uuid(item);
            if (id == null || rooms.contains(id)) {
                throw new Refused("invalid_breakout");
            }
            requireRoom(room, id);
            rooms.add(id);
        }
        return rooms;
    }

    private void requireRoom(Room room, UUID id) {
        if (!room.live.contains(id) || !"room".equals(this.elements.typeOf(room.boardId, id))) {
            throw new Refused("invalid_breakout");
        }
    }

    /** The name of a person on the board, or null if they are not there. */
    private static String nameOf(Room room, UUID person) {
        return room.connections.stream()
            .filter((other) -> other.person().equals(person))
            .map((other) -> other.name)
            .findFirst()
            .orElse(null);
    }

    /** A view as {@code view} sends it, checked, or null when it is missing or not one. */
    private static ObjectNode viewOf(JsonNode node) {
        if (node == null || !node.isObject()) {
            return null;
        }
        ObjectNode view = JSON.createObjectNode();
        for (String name : List.of("x", "y", "w", "h")) {
            JsonNode value = node.get(name);
            if (value == null || !value.isNumber() || !Double.isFinite(value.doubleValue())) {
                return null;
            }
            view.put(name, value.doubleValue());
        }
        double w = view.get("w").doubleValue();
        double h = view.get("h").doubleValue();
        if (w <= 0 || h <= 0 || w > MAX_VIEW_SIDE || h > MAX_VIEW_SIDE) {
            return null;
        }
        return view;
    }

    /**
     * Places a person who opens the board during a breakout and has no room in the room
     * with the fewest people present. The lock is held. @return whether they were placed
     */
    private boolean placeLateComer(Room room, Connection connection) {
        Breakout breakout = room.breakout;
        if (breakout == null || !breakout.running() || breakout.members().containsKey(connection.person())
                || breakout.members().size() >= Breakout.MOST_MEMBERS) {
            return false;
        }
        // Owners and editors who come late are facilitators, not participants.
        if (!connection.guest() && connection.role.atLeast(Role.EDITOR)
                && connection.accountId.equals(breakout.startedBy())) {
            return false;
        }
        UUID target = breakout.emptiest(room.connections.stream().map(Connection::person).toList());
        if (target == null) {
            return false;
        }
        setBreakout(room, breakout.placed(connection.person(), connection.name, target));
        return true;
    }

    private void setBreakout(Room room, Breakout breakout) {
        if (breakout == null) {
            this.breakouts.delete(room.boardId);
        }
        else {
            this.breakouts.save(room.boardId, breakout);
        }
        room.breakout = breakout;
    }

    private static ObjectNode breakoutMessage(Room room, Connection by, Long seq) {
        ObjectNode message = message("breakout");
        if (by != null) {
            message.put("by", by.id);
        }
        if (seq != null) {
            message.put("seq", seq);
        }
        return putBreakout(message, room.breakout);
    }

    private static ObjectNode putBreakout(ObjectNode message, Breakout breakout) {
        if (breakout == null) {
            message.putNull("breakout");
            return message;
        }
        ObjectNode node = message.putObject("breakout").put("state", breakout.running() ? "running" : "assigning");
        if (breakout.timerRun() != null) {
            node.put("timerRun", breakout.timerRun().toString());
        }
        else {
            node.putNull("timerRun");
        }
        node.put("startedBy", breakout.startedBy() != null ? breakout.startedBy().toString() : null);
        ArrayNode rooms = node.putArray("rooms");
        breakout.rooms().forEach((id) -> rooms.add(id.toString()));
        ArrayNode members = node.putArray("members");
        breakout.members()
            .forEach((person, member) -> members.addObject()
                .put("person", person.toString())
                .put("name", member.name())
                .put("room", member.room().toString()));
        return message;
    }

    // ---- Note inboxes ------------------------------------------------------------------

    /** How long an inbox can be opened for, in minutes. */
    static final Set<Integer> INBOX_MINUTES = Set.of(30, 120, 1440);

    /** The most notes an inbox takes in one opening. */
    static final int MOST_GUEST_NOTES = 300;

    /** Why a note from a guest was not added. */
    public enum GuestNote {
        ADDED, CLOSED, FULL, BOARD_FULL
    }

    /**
     * Opens a note inbox for guests with a new link, or closes it. Editors and
     * the owner may. Everybody on the board is told, with the link while open.
     */
    private void inbox(Room room, Connection connection, Long seq, JsonNode message) {
        requireEditor(connection);
        UUID element = uuid(message.get("element"));
        JsonNode open = message.get("open");
        boolean opening = open != null && open.isIntegralNumber() && INBOX_MINUTES.contains(open.intValue());
        if (element == null || !(opening || (open != null && open.isBoolean() && !open.booleanValue()))) {
            throw new Refused("invalid_inbox");
        }
        synchronized (room) {
            if (!room.live.contains(element) || !"inbox".equals(this.elements.typeOf(room.boardId, element))) {
                throw new Refused("invalid_inbox");
            }
            if (opening) {
                NoteInboxes.Open opened = this.inboxes.open(room.boardId, element, connection.accountId,
                        Duration.ofMinutes(open.intValue()));
                room.openInboxes.put(element, opened.closesAt());
                sendToAll(room, inboxMessage(element, opened, connection, seq));
            }
            else {
                this.inboxes.close(room.boardId, List.of(element));
                room.openInboxes.remove(element);
                sendToAll(room, inboxMessage(element, null, connection, seq));
            }
        }
    }

    /** Closes the inboxes of the room whose time ran out and tells everybody. The lock is held. */
    private void closeEndedInboxes(Room room, Instant now) {
        List<UUID> ended = room.openInboxes.entrySet()
            .stream()
            .filter((entry) -> !entry.getValue().isAfter(now))
            .map(Map.Entry::getKey)
            .toList();
        if (ended.isEmpty()) {
            return;
        }
        this.inboxes.close(room.boardId, ended);
        ended.forEach((element) -> {
            room.openInboxes.remove(element);
            sendToAll(room, inboxMessage(element, null, null, null));
        });
    }

    /** Who the people on a board are told made a change that came through the MCP server. */
    public static final String ASSISTANT = "assistant";

    /**
     * Changes the board for somebody who does not have it open: an assistant
     * acting for a person through the MCP server. The same checks as for a
     * browser apply, apart from the role, which the caller has checked.
     * Everybody on the board sees the change at once. Works also when nobody has
     * the board open.
     * @return the elements as stored now, then the tombstones of those deleted
     * @throws Refused when the change is not allowed; nothing is stored then
     */
    public List<Element> apply(UUID boardId, UUID accountId, List<Incoming> puts, List<UUID> deletes) {
        return apply(boardId, accountId, puts, deletes, null);
    }

    /**
     * As {@link #apply(UUID, UUID, List, List)}, for a request of the assistant
     * on the board: the browsers are told the request with the change, as
     * {@code assistant:<request>}, so that the one that asked can take all of
     * it back in one step.
     */
    public List<Element> apply(UUID boardId, UUID accountId, List<Incoming> puts, List<UUID> deletes, String request) {
        String by = request != null ? ASSISTANT + ":" + request : ASSISTANT;
        if (puts.size() + deletes.size() > MAX_BATCH) {
            throw new Refused("invalid_message");
        }
        requireOwnFiles(boardId, puts);
        while (true) {
            Room room = this.rooms.computeIfAbsent(boardId, this::newRoom);
            synchronized (room) {
                if (room.closed) {
                    continue;
                }
                try {
                    List<Element> changed = new ArrayList<>();
                    if (!puts.isEmpty()) {
                        changed.addAll(store(room, accountId, by, null, null, puts));
                    }
                    if (!deletes.isEmpty()) {
                        changed.addAll(remove(room, accountId, by, null, null, deletes));
                    }
                    return changed;
                }
                finally {
                    if (room.connections.isEmpty()) {
                        room.closed = true;
                        this.rooms.remove(boardId, room);
                    }
                }
            }
        }
    }

    /** The messages of the board's socket that a tool may run for a person: what a moderator does by hand. */
    private static final Set<String> COMMANDS = Set.of("timer", "breakout", "inbox", "chat", "comment", "wheel");

    /** When the assistants of a person sent their last chat messages, by account; the limit of a connection. */
    private final Map<UUID, ArrayDeque<Long>> chatOfTools = new ConcurrentHashMap<>();

    /**
     * What a command did.
     * @param refused the code the board refused it with, or null
     * @param stale whether nothing changed because the board was not in the state the command was for
     * @param state the timer, the breakout or the inbox as it is afterwards
     */
    public record Outcome(String refused, boolean stale, ObjectNode state) {
    }

    /**
     * Runs a message of the board's socket ({@code timer}, {@code breakout},
     * {@code inbox}, {@code chat}, {@code comment}, {@code wheel}) for a person whose assistant
     * asks for it, with the rules, roles and limits the message has when a
     * browser sends it. The board need not be open. A command for a timer that
     * names no run is meant for the run that is there.
     */
    public Outcome command(UUID boardId, UUID accountId, String name, Role role, ObjectNode message) {
        String type = string(message.get("type"));
        if (type == null || !COMMANDS.contains(type)) {
            throw new Refused("invalid_message");
        }
        ArrayDeque<Long> chatSentAt = this.chatOfTools.computeIfAbsent(accountId, (id) -> new ArrayDeque<>());
        while (true) {
            Room room = this.rooms.computeIfAbsent(boardId, this::newRoom);
            synchronized (room) {
                if (room.closed) {
                    continue;
                }
                try {
                    Connection standIn = new Connection(boardId, accountId, name, role, chatSentAt);
                    Instant now = this.clock.instant();
                    String refused = null;
                    try {
                        switch (type) {
                            case "timer" -> timer(room, standIn, null, withRun(room, message, now));
                            case "breakout" -> breakout(room, standIn, null, message);
                            case "inbox" -> inbox(room, standIn, null, message);
                            case "chat" -> chat(room, standIn, null, message);
                            case "wheel" -> wheel(room, standIn, null, message);
                            default -> comment(room, standIn, null, message);
                        }
                    }
                    catch (Refused ex) {
                        refused = ex.code();
                    }
                    boolean stale = false;
                    for (JsonNode told : standIn.told) {
                        if ("refused".equals(told.path("type").asString(""))) {
                            refused = told.path("code").asString("refused");
                        }
                        else {
                            stale = true;
                        }
                    }
                    ObjectNode state = JSON.createObjectNode();
                    switch (type) {
                        case "timer" -> {
                            UUID element = uuid(message.get("element"));
                            if (element == null) {
                                putTimer(state, room.timer, now);
                            }
                            else {
                                putElementTimer(state, room.elementTimers.get(element), now);
                            }
                        }
                        case "breakout" -> putBreakout(state, room.breakout);
                        case "wheel" -> {
                            // The wheel as it is now: a spin that did not happen leaves the last one.
                            UUID element = uuid(message.get("element"));
                            Element wheel = element == null || !room.live.contains(element) ? null
                                    : this.elements.find(boardId, element);
                            if (wheel != null && wheel.type().equals("wheel")) {
                                state.set("wheel", wheel.data().deepCopy());
                            }
                        }
                        case "inbox" -> {
                            Instant closesAt = room.openInboxes.get(uuid(message.get("element")));
                            state.put("open", closesAt != null);
                            if (closesAt != null) {
                                state.put("closesAt", closesAt.toEpochMilli());
                            }
                        }
                        default -> {
                        }
                    }
                    state.put("now", now.toEpochMilli());
                    return new Outcome(refused,
                            refused == null && stale && !type.equals("chat") && !type.equals("wheel"), state);
                }
                finally {
                    if (room.connections.isEmpty()) {
                        room.closed = true;
                        this.rooms.remove(boardId, room);
                    }
                }
            }
        }
    }

    /** The command with the run of the timer it is for, when it names none. */
    private static JsonNode withRun(Room room, ObjectNode message, Instant now) {
        if (message.has("run")) {
            return message;
        }
        ObjectNode filled = message.deepCopy();
        UUID element = uuid(message.get("element"));
        if (element != null) {
            ElementTimer current = room.elementTimers.get(element);
            if (current != null) {
                filled.put("run", current.run().toString());
            }
            else {
                filled.putNull("run");
            }
        }
        else {
            // Without a timer the command is for a run that is not there, and changes nothing.
            filled.put("run", (room.timer != null && !room.timer.forgotten(now) ? room.timer.countdown().run()
                    : UUID.randomUUID())
                .toString());
        }
        return filled;
    }

    /**
     * A person on a board now.
     * @param connection the id of the tab, which bringing names
     * @param person the account or the guest: the same on every tab, and what a breakout assigns
     * @param room the room of the breakout the person is assigned to, or null
     */
    public record Present(String connection, UUID person, String name, String role, boolean guest, UUID room) {
    }

    /** The people who have the board open now, one entry per tab. */
    public List<Present> people(UUID boardId) {
        Room room = this.rooms.get(boardId);
        if (room == null) {
            return List.of();
        }
        synchronized (room) {
            Breakout breakout = room.breakout;
            return room.connections.stream()
                .map((connection) -> new Present(connection.id, connection.person(), connection.name,
                        connection.role.key(), connection.guest(),
                        breakout != null && breakout.members().containsKey(connection.person())
                                ? breakout.members().get(connection.person()).room() : null))
                .toList();
        }
    }

    /** The timer and the breakout of a board as they are now, and its open inboxes. */
    public ObjectNode workshopState(UUID boardId) {
        while (true) {
            Room room = this.rooms.computeIfAbsent(boardId, this::newRoom);
            synchronized (room) {
                if (room.closed) {
                    continue;
                }
                try {
                    Instant now = this.clock.instant();
                    ObjectNode state = JSON.createObjectNode().put("now", now.toEpochMilli());
                    putTimer(state, room.timer, now);
                    putBreakout(state, room.breakout);
                    ArrayNode timers = state.putArray("elementTimers");
                    room.elementTimers.values()
                        .forEach((timer) -> putElementTimer(timers.addObject().put("element", timer.element().toString()),
                                timer, now));
                    ArrayNode open = state.putArray("openInboxes");
                    room.openInboxes.keySet().forEach((element) -> open.add(element.toString()));
                    return state;
                }
                finally {
                    if (room.connections.isEmpty()) {
                        room.closed = true;
                        this.rooms.remove(boardId, room);
                    }
                }
            }
        }
    }

    /**
     * Brings everybody on the board, or the named tabs, to the view of a tab of
     * the person, as "Bring everyone to me" does: with its limit, and only for
     * a tab of this person that has the board open as an editor.
     * @return how many tabs were asked to come; -1 when the tab is not there, -2 when brought too often
     */
    public int bringTo(UUID boardId, UUID accountId, String connectionId, List<String> tabs) {
        Room room = this.rooms.get(boardId);
        Connection own = room == null ? null
                : room.connections.stream()
                    .filter((connection) -> connection.id.equals(connectionId) && !connection.guest()
                            && accountId.equals(connection.accountId) && connection.role.atLeast(Role.EDITOR))
                    .findFirst()
                    .orElse(null);
        if (own == null) {
            return -1;
        }
        List<Connection> targets = room.connections.stream()
            .filter((other) -> other != own && (tabs == null || tabs.contains(other.id)))
            .toList();
        if (targets.isEmpty()) {
            return 0;
        }
        if (!withinLimit(own.bringSentAt, BRING_LIMIT)) {
            return -2;
        }
        ObjectNode brought = message("brought").put("by", own.id);
        targets.forEach((other) -> send(other, brought));
        return targets.size();
    }

    /**
     * Changes entries of a to-do list for somebody who does not have the board
     * open, one change after the other as {@link TodoChanges} takes them, with
     * the rule of the web app for locked lists: they can be ticked, not written.
     * Everybody on the board sees the list at once.
     * @return the list as stored now, or nothing when no change changed it
     * @throws Refused {@code invalid_todo} when the element is no list of the
     * board or a change is none, {@code locked} for writing in a locked list;
     * nothing is stored then
     */
    public List<Element> applyTodo(UUID boardId, UUID accountId, UUID elementId, List<JsonNode> ops, String request) {
        String by = request != null ? ASSISTANT + ":" + request : ASSISTANT;
        while (true) {
            Room room = this.rooms.computeIfAbsent(boardId, this::newRoom);
            synchronized (room) {
                if (room.closed) {
                    continue;
                }
                try {
                    Element stored = room.live.contains(elementId) ? this.elements.find(room.boardId, elementId)
                            : null;
                    if (stored == null || !stored.type().equals("todo")) {
                        throw new Refused("invalid_todo");
                    }
                    ObjectNode data = stored.data();
                    boolean changed = false;
                    for (JsonNode op : ops) {
                        if (LockCheck.locked(stored) && !"done".equals(op.path("op").asString(null))) {
                            throw new Refused("locked");
                        }
                        ObjectNode next = TodoChanges.apply(data, op);
                        if (next != null) {
                            data = next;
                            changed = true;
                        }
                    }
                    if (!changed) {
                        return List.of();
                    }
                    List<Element> put = this.elements.put(room.boardId, accountId, null,
                            List.of(new Incoming(stored.id(), stored.type(), stored.z(), data, false, null)));
                    changed(room, accountId, by, null, null, put);
                    return put;
                }
                finally {
                    if (room.connections.isEmpty()) {
                        room.closed = true;
                        this.rooms.remove(boardId, room);
                    }
                }
            }
        }
    }

    /**
     * Adds a sticky note from a guest to the landing zone of an open inbox: in
     * the first free cell, the inbox growing by a row when none is free, on top
     * of everything. Everybody on the board sees it at once. Works also when
     * nobody has the board open.
     */
    public GuestNote addGuestNote(NoteInboxes.Open inbox, String color, String text, String guest) {
        while (true) {
            Room room = this.rooms.computeIfAbsent(inbox.boardId(), this::newRoom);
            synchronized (room) {
                if (room.closed) {
                    continue;
                }
                try {
                    return addGuestNote(room, inbox, color, text, guest);
                }
                finally {
                    // A room that was made only for this note is given up again.
                    if (room.connections.isEmpty()) {
                        room.closed = true;
                        this.rooms.remove(inbox.boardId(), room);
                    }
                }
            }
        }
    }

    private GuestNote addGuestNote(Room room, NoteInboxes.Open inbox, String color, String text, String guest) {
        Element element = this.elements.find(room.boardId, inbox.elementId());
        if (element == null || !"inbox".equals(element.type())) {
            return GuestNote.CLOSED;
        }
        if (room.live.size() + 2 > MAX_ELEMENTS) {
            return GuestNote.BOARD_FULL;
        }
        if (!this.inboxes.receive(inbox.token(), MOST_GUEST_NOTES)) {
            return this.inboxes.byToken(inbox.token()).isPresent() ? GuestNote.FULL : GuestNote.CLOSED;
        }
        ObjectNode data = element.data();
        InboxGrid.Box box = new InboxGrid.Box(data.get("x").doubleValue(), data.get("y").doubleValue(),
                data.get("w").doubleValue(), data.get("h").doubleValue());
        InboxGrid.Box zone = new InboxGrid.Box(box.x(), box.y() + InboxGrid.HEADER, box.w(),
                box.h() - InboxGrid.HEADER);
        InboxGrid.Place place = InboxGrid.place(box, this.elements.notesIn(room.boardId, zone));
        List<Incoming> incoming = new ArrayList<>();
        if (place.inboxHeight() > box.h()) {
            ObjectNode taller = data.deepCopy();
            taller.put("h", place.inboxHeight());
            incoming.add(new Incoming(element.id(), element.type(), element.z(), taller, false, null));
        }
        ObjectNode note = JSON.createObjectNode()
            .put("x", place.x())
            .put("y", place.y())
            .put("w", InboxGrid.CELL)
            .put("h", InboxGrid.CELL)
            .put("color", color)
            .put("text", text);
        if (guest != null && !guest.isBlank()) {
            note.put("guest", guest.strip());
        }
        incoming.add(ElementCheck.check(JSON.createObjectNode()
            .put("id", UUID.randomUUID().toString())
            .put("type", "note")
            .put("z", this.elements.topZ(room.boardId) + 1)
            .set("data", note)));
        List<Element> stored = this.elements.put(room.boardId, null, incoming);
        stored.forEach((one) -> room.live.add(one.id()));
        ObjectNode message = message("elements").put("by", "guest");
        ArrayNode list = message.putArray("elements");
        stored.forEach((one) -> list.add(json(one)));
        sendToAll(room, message);
        return GuestNote.ADDED;
    }

    /** Whether an inbox is open, with its link and closing time, or closed for null. */
    private ObjectNode inboxMessage(UUID element, NoteInboxes.Open open, Connection by, Long seq) {
        ObjectNode message = message("inbox").put("element", element.toString());
        if (by != null) {
            message.put("by", by.id);
        }
        if (seq != null) {
            message.put("seq", seq);
        }
        return open == null ? message.put("open", false) : putInbox(message, open);
    }

    private ObjectNode putInbox(ObjectNode node, NoteInboxes.Open open) {
        return node.put("open", true)
            .put("url", this.settings.link("/g/" + open.token()))
            .put("closesAt", open.closesAt().toEpochMilli());
    }

    private void delete(Room room, Connection connection, Long seq, JsonNode list) {
        requireEditor(connection);
        List<UUID> ids = ids(list);
        synchronized (room) {
            remove(room, connection.accountId, connection.id, seq, connection, ids);
        }
    }

    /** Deletes elements and tells everybody. The room's lock is held. */
    private List<Element> remove(Room room, UUID accountId, String by, Long seq, Connection sender, List<UUID> ids) {
        List<Element> going = this.elements.liveOf(room.boardId, ids.stream().filter(room.live::contains).toList());
        if (going.stream().anyMatch(LockCheck::locked)) {
            throw new Refused("locked");
        }
        // Taking away only anonymous voting dots names nobody in the history.
        boolean anonymous = !going.isEmpty()
                && going.stream().allMatch((element) -> ElementCheck.anonymousDot(element.type(), element.data()));
        List<Element> tombstones = this.elements.delete(room.boardId, anonymous ? null : accountId,
                sender != null && !anonymous ? sender.guestName() : null, ids);
        tombstones.forEach((element) -> room.live.remove(element.id()));
        // A timer brought back by "Undo" shows its set time; browsers drop the run of what is gone.
        List<UUID> stopped = tombstones.stream()
            .map(Element::id)
            .filter(room.elementTimers::containsKey)
            .toList();
        this.elementTimers.delete(room.boardId, stopped);
        stopped.forEach(room.elementTimers::remove);
        // Browsers close the players of what is gone; a video brought back is not playing.
        tombstones.forEach((element) -> room.videos.remove(element.id()));
        // An inbox that goes ends its link; brought back by "Undo", it is closed.
        List<UUID> closed = tombstones.stream()
            .map(Element::id)
            .filter(room.openInboxes::containsKey)
            .toList();
        this.inboxes.close(room.boardId, closed);
        closed.forEach(room.openInboxes::remove);
        changed(room, accountId, by, seq, sender, tombstones);
        closed.forEach((element) -> sendToAll(room, inboxMessage(element, null, null, null)));
        // The people of a room that goes are no longer placed.
        if (room.breakout != null) {
            Breakout left = room.breakout.without(tombstones.stream().map(Element::id).toList());
            if (left != room.breakout) {
                setBreakout(room, left);
                sendToAll(room, breakoutMessage(room, null, null));
            }
        }
        return tombstones;
    }

    /** Tells everybody what changed. The sender is told in any case, so that it knows its change was handled. */
    private void changed(Room room, Connection by, Long seq, List<Element> changed) {
        changed(room, by.accountId, by.id, seq, by, changed);
    }

    private void changed(Room room, UUID accountId, String by, Long seq, Connection sender, List<Element> changed) {
        ObjectNode message = elementsMessage(by, seq, changed);
        if (changed.isEmpty()) {
            if (sender != null) {
                send(sender, message);
            }
            return;
        }
        Instant now = this.clock.instant();
        Instant noted = room.noted.get(accountId);
        // Guests are nobody's "last worked on".
        if (accountId != null && (noted == null || noted.plus(NOTE_EVERY).isBefore(now))) {
            this.boards.edited(room.boardId, accountId);
            room.noted.put(accountId, now);
        }
        sendToAll(room, message);
    }

    private static ObjectNode elementsMessage(String by, Long seq, List<Element> elements) {
        ObjectNode message = message("elements").put("by", by);
        if (seq != null) {
            message.put("seq", seq);
        }
        ArrayNode list = message.putArray("elements");
        elements.forEach((element) -> list.add(json(element)));
        return message;
    }

    private void cursor(Room room, Connection connection, JsonNode message) {
        JsonNode hidden = message.get("hidden");
        if (hidden != null && hidden.isBoolean() && hidden.booleanValue()) {
            // The pointer is hidden for a while, such as while the person takes an anonymous voting dot.
            sendToOthers(room, connection, message("cursor").put("id", connection.id).put("hidden", true));
            return;
        }
        JsonNode x = message.get("x");
        JsonNode y = message.get("y");
        if (x == null || y == null || !x.isNumber() || !y.isNumber() || !Double.isFinite(x.doubleValue())
                || !Double.isFinite(y.doubleValue())) {
            return;
        }
        sendToOthers(room, connection,
                message("cursor").put("id", connection.id).put("x", x.doubleValue()).put("y", y.doubleValue()));
    }

    /** The largest side of a shared view, in board units: far beyond any zoom the web app allows. */
    private static final double MAX_VIEW_SIDE = 1e7;

    /**
     * The part of the board a person sees: its middle and its size in board units.
     * Passed on to the others, so that they can follow it.
     */
    private void view(Room room, Connection connection, JsonNode message) {
        double[] values = new double[4];
        String[] names = { "x", "y", "w", "h" };
        for (int i = 0; i < names.length; i++) {
            JsonNode value = message.get(names[i]);
            if (value == null || !value.isNumber() || !Double.isFinite(value.doubleValue())) {
                return;
            }
            values[i] = value.doubleValue();
        }
        if (values[2] <= 0 || values[3] <= 0 || values[2] > MAX_VIEW_SIDE || values[3] > MAX_VIEW_SIDE) {
            return;
        }
        ObjectNode shared = message("view").put("id", connection.id)
            .put("x", values[0])
            .put("y", values[1])
            .put("w", values[2])
            .put("h", values[3]);
        // The zoom lets a follower see the same part at the same size, whatever their screen.
        JsonNode zoom = message.get("zoom");
        if (zoom != null && zoom.isNumber() && Double.isFinite(zoom.doubleValue()) && zoom.doubleValue() > 0
                && zoom.doubleValue() <= MAX_VIEW_ZOOM) {
            shared.put("zoom", zoom.doubleValue());
        }
        sendToOthers(room, connection, shared);
    }

    /** The largest zoom passed on with a shared view: far beyond any zoom the web app allows. */
    private static final double MAX_VIEW_ZOOM = 1000;

    /** Tells a person that someone started or stopped following their view. */
    private void follow(Room room, Connection connection, JsonNode message) {
        String target = string(message.get("id"));
        JsonNode on = message.get("on");
        if (on == null || !on.isBoolean()) {
            return;
        }
        room.connections.stream()
            .filter((other) -> other != connection && other.id.equals(target))
            .findFirst()
            .ifPresent((other) -> send(other,
                    message("followed").put("by", connection.id).put("on", on.booleanValue())));
    }

    /** The emoji people may send as live reactions. */
    static final Set<String> LIVE_EMOJI = Set.of("👍", "❤️", "👏", "😂", "😮", "🎉");

    /** How many live reactions one connection may send within {@link #LIVE_WINDOW}. */
    static final int LIVE_LIMIT = 10;

    static final Duration LIVE_WINDOW = Duration.ofSeconds(10);

    /**
     * A live reaction: passed on to the others at once and never stored. Any member may
     * send one, viewers too; emoji outside the set and more than the limit are dropped.
     */
    private void live(Room room, Connection connection, JsonNode message) {
        String emoji = string(message.get("emoji"));
        if (emoji == null || !LIVE_EMOJI.contains(emoji)) {
            return;
        }
        if (!withinLimit(connection.liveSentAt, LIVE_LIMIT)) {
            return;
        }
        sendToOthers(room, connection, message("live").put("by", connection.id).put("emoji", emoji));
    }

    /** How many elements one highlight may point at. */
    static final int HIGHLIGHT_MOST = 50;

    /** How many highlights one connection may send within {@link #LIVE_WINDOW}. */
    static final int HIGHLIGHT_LIMIT = 5;

    /**
     * A highlight: elements somebody points everybody to, passed on to the others at once and never
     * stored. Anybody on the board may send one, viewers and guests too. Ids of elements that are not
     * on the board are left out; a highlight with none left, too many ids or over the limit is dropped.
     */
    private void highlight(Room room, Connection connection, JsonNode list) {
        if (list == null || !list.isArray() || list.isEmpty() || list.size() > HIGHLIGHT_MOST) {
            return;
        }
        List<UUID> ids = new ArrayList<>();
        for (JsonNode item : list) {
            try {
                ids.add(UUID.fromString(string(item)));
            }
            catch (IllegalArgumentException ex) {
                // Not an element of any board.
            }
        }
        ArrayNode found = JSON.createArrayNode();
        synchronized (room) {
            ids.stream().distinct().filter(room.live::contains).forEach((id) -> found.add(id.toString()));
        }
        if (found.isEmpty() || !withinLimit(connection.highlightSentAt, HIGHLIGHT_LIMIT)) {
            return;
        }
        ObjectNode message = message("highlight").put("by", connection.id);
        message.set("ids", found);
        sendToOthers(room, connection, message);
    }

    /**
     * A highlight that the assistant sends for a person from their tab on the board (#415): the
     * elements glow for everybody, the person's own tab included, and the others are told whose
     * it is, as for a highlight from that tab. Ids that are not on the board are left out.
     * @return how many elements were highlighted; -1 when the tab is not on the board, -2 over the limit
     */
    public int highlightFor(UUID boardId, UUID accountId, String connectionId, List<UUID> ids) {
        Room room = this.rooms.get(boardId);
        Connection own = room == null ? null
                : room.connections.stream()
                    .filter((connection) -> connection.id.equals(connectionId) && !connection.guest()
                            && accountId.equals(connection.accountId))
                    .findFirst()
                    .orElse(null);
        if (own == null) {
            return -1;
        }
        ArrayNode found = JSON.createArrayNode();
        synchronized (room) {
            ids.stream().distinct().filter(room.live::contains).limit(HIGHLIGHT_MOST)
                .forEach((id) -> found.add(id.toString()));
        }
        if (found.isEmpty()) {
            return 0;
        }
        if (!withinLimit(own.highlightSentAt, HIGHLIGHT_LIMIT)) {
            return -2;
        }
        ObjectNode message = message("highlight").put("by", own.id);
        message.set("ids", found);
        room.connections.forEach((connection) -> send(connection, message));
        return found.size();
    }

    /** How often one connection may bring people to its view within {@link #LIVE_WINDOW}. */
    static final int BRING_LIMIT = 5;

    /**
     * Brings people to the sender's view: the connections named in {@code ids}, or everybody else
     * with {@code all}. Each of them is told by {@code brought} and then follows the sender. Only
     * owners and editors may; from anybody else, and over the limit, it is dropped. Nothing is stored.
     */
    private void bring(Room room, Connection connection, JsonNode message) {
        if (connection.guest() || !connection.role.atLeast(Role.EDITOR)) {
            return;
        }
        JsonNode all = message.get("all");
        JsonNode list = message.get("ids");
        Set<String> named = new HashSet<>();
        boolean everybody = all != null && all.isBoolean() && all.booleanValue();
        if (!everybody) {
            if (list == null || !list.isArray() || list.isEmpty() || list.size() > MAX_BROUGHT) {
                return;
            }
            list.forEach((item) -> {
                String id = string(item);
                if (id != null) {
                    named.add(id);
                }
            });
        }
        List<Connection> targets = room.connections.stream()
            .filter((other) -> other != connection && (everybody || named.contains(other.id)))
            .toList();
        if (targets.isEmpty() || !withinLimit(connection.bringSentAt, BRING_LIMIT)) {
            return;
        }
        ObjectNode brought = message("brought").put("by", connection.id);
        targets.forEach((other) -> send(other, brought));
    }

    /** How many connections one bring may name. */
    static final int MAX_BROUGHT = 100;

    /** Whether one more message fits into the limit within {@link #LIVE_WINDOW}; counts it when it does. */
    private boolean withinLimit(ArrayDeque<Long> sentAt, int limit) {
        long now = this.clock.millis();
        synchronized (sentAt) {
            while (!sentAt.isEmpty() && sentAt.peekFirst() <= now - LIVE_WINDOW.toMillis()) {
                sentAt.pollFirst();
            }
            if (sentAt.size() >= limit) {
                return false;
            }
            sentAt.addLast(now);
            return true;
        }
    }

    private void selection(Room room, Connection connection, JsonNode list) {
        ObjectNode message = message("selection").put("id", connection.id);
        ArrayNode ids = message.putArray("ids");
        ids(list, true).forEach((id) -> ids.add(id.toString()));
        sendToOthers(room, connection, message);
    }

    private static void requireEditor(Connection connection) {
        if (!connection.role.atLeast(Role.EDITOR)) {
            throw new Refused("forbidden");
        }
    }

    /** An id, or null where the value is none. */
    private static UUID uuid(JsonNode node) {
        if (node == null || !node.isString()) {
            return null;
        }
        try {
            return UUID.fromString(node.stringValue());
        }
        catch (IllegalArgumentException ex) {
            return null;
        }
    }

    private static List<UUID> ids(JsonNode list) {
        return ids(list, false);
    }

    private static List<UUID> ids(JsonNode list, boolean mayBeEmpty) {
        if (list == null || !list.isArray() || list.size() > MAX_BATCH || (list.isEmpty() && !mayBeEmpty)) {
            throw new Refused("invalid_message");
        }
        List<UUID> ids = new ArrayList<>();
        for (int i = 0; i < list.size(); i++) {
            try {
                ids.add(UUID.fromString(string(list.get(i))));
            }
            catch (IllegalArgumentException ex) {
                throw new Refused("invalid_message");
            }
        }
        return ids;
    }

    private static String string(JsonNode node) {
        return node != null && node.isString() ? node.stringValue() : "";
    }

    private void refuse(Connection connection, Long seq, String code) {
        ObjectNode message = message("refused").put("code", code);
        if (seq != null) {
            message.put("seq", seq);
        }
        send(connection, message);
    }

    // ---- When the board or the access to it changes ----------------------------------

    /** After a board was renamed, restyled, shared differently or deleted: the people on it follow at once. */
    @TransactionalEventListener(fallbackExecution = true)
    void onBoardChanged(BoardChanged event) {
        Room room = this.rooms.get(event.boardId());
        if (room == null) {
            return;
        }
        Optional<ObjectNode> board = this.jdbc
            .sql("SELECT name, background FROM boards WHERE id = ? AND deleted_at IS NULL")
            .param(event.boardId())
            .query((rs, row) -> message("board").put("name", rs.getString("name"))
                .put("background", rs.getString("background")))
            .optional();
        if (board.isEmpty()) {
            room.connections.forEach((connection) -> end(connection, GONE));
            return;
        }
        room.connections.forEach(this::recheck);
        sendToAll(room, board.get());
        // A member who was removed is taken out of the parking lots.
        sendToAll(room, putParkings(message("parkings"), this.parkings.of(event.boardId())));
    }

    /** After all sessions of an account were ended: what the person has open closes at once. */
    @TransactionalEventListener(fallbackExecution = true)
    void onSessionsEnded(SessionsEnded event) {
        this.rooms.values()
            .forEach((room) -> room.connections.stream()
                .filter((connection) -> event.accountId().equals(connection.accountId))
                .forEach(this::recheck));
    }

    /**
     * Once a minute every connection is checked against the session it was opened
     * with and against the membership. This ends connections of people who signed
     * out, whose session ran out or whose account is gone.
     */
    @Scheduled(fixedDelay = 1, timeUnit = TimeUnit.MINUTES)
    public void recheckAll() {
        this.rooms.values().forEach((room) -> room.connections.forEach(this::recheck));
    }

    @Scheduled(fixedDelay = 1, timeUnit = TimeUnit.HOURS)
    void purgeTombstones() {
        this.elements.purgeTombstones();
        // Timers of boards nobody has open; open boards forget theirs every second.
        this.timers.purge();
        this.inboxes.purge();
    }

    /** After a guest link was revoked, a guest removed or guest links switched off: guests go at once. */
    @TransactionalEventListener(fallbackExecution = true)
    void onGuestsChanged(GuestLinks.GuestsChanged event) {
        this.rooms.values()
            .stream()
            .filter((room) -> event.boardId() == null || room.boardId.equals(event.boardId()))
            .forEach((room) -> room.connections.stream().filter(Connection::guest).forEach(this::recheck));
    }

    private void recheck(Connection connection) {
        if (connection.guest()) {
            Optional<Role> role = this.guests.stillThere(connection.guestId, connection.boardId);
            if (role.isEmpty()) {
                end(connection, GONE);
            }
            else if (role.get() != connection.role) {
                connection.role = role.get();
                send(connection, message("role").put("role", role.get().key()));
            }
            return;
        }
        if (!this.sessions.exists(connection.httpSessionId, connection.accountId)) {
            end(connection, SIGNED_OUT);
            return;
        }
        try {
            Role role = this.access.require(connection.boardId, connection.accountId, Role.VIEWER).role();
            if (role != connection.role) {
                connection.role = role;
                send(connection, message("role").put("role", role.key()));
            }
        }
        catch (ApiException ex) {
            end(connection, GONE);
        }
    }

    private void end(Connection connection, CloseStatus status) {
        leave(connection);
        close(connection.socket, status);
    }

    // ---- Messages to browsers -------------------------------------------------------

    private ObjectNode init(Room room, Connection connection, String boardName, String background) {
        ObjectNode init = message("init");
        person(init.putObject("you"), connection);
        init.put("voter", voterOf(connection));
        init.put("role", connection.role.key());
        init.putObject("board").put("name", boardName).put("background", background);
        ArrayNode list = init.putArray("elements");
        this.elements.of(room.boardId).forEach((element) -> list.add(json(element)));
        ArrayNode people = init.putArray("people");
        room.connections.forEach((other) -> person(people.addObject(), other));
        putReactions(init, this.reactions.of(room.boardId));
        putComments(init, this.comments.of(room.boardId));
        putParkings(init, this.parkings.of(room.boardId));
        Instant now = this.clock.instant();
        init.put("now", now.toEpochMilli());
        putTimer(init, room.timer, now);
        putBreakout(init, room.breakout);
        ArrayNode inboxes = init.putArray("inboxes");
        this.inboxes.of(room.boardId).forEach((inbox) -> inboxes.add(putInbox(JSON.createObjectNode()
            .put("element", inbox.elementId().toString()), inbox)));
        ArrayNode elementTimers = init.putArray("elementTimers");
        room.elementTimers.values().forEach((timer) -> {
            ObjectNode entry = elementTimers.addObject().put("element", timer.element().toString());
            putElementTimer(entry, timer, now);
        });
        ArrayNode videos = init.putArray("elementVideos");
        room.videos.forEach((element, playback) -> putPlayback(videos.addObject().put("element", element.toString()),
                playback));
        return init;
    }

    /** How a timer element runs now, or that it was reset, with the server's time to count from. */
    private static ObjectNode elementTimerMessage(Room room, UUID element, Connection by, Long seq, Instant now) {
        ObjectNode message = message("elementTimer").put("element", element.toString());
        if (by != null) {
            message.put("by", by.id);
        }
        if (seq != null) {
            message.put("seq", seq);
        }
        message.put("now", now.toEpochMilli());
        return putElementTimer(message, room.elementTimers.get(element), now);
    }

    private static ObjectNode putElementTimer(ObjectNode message, ElementTimer timer, Instant now) {
        if (timer == null) {
            message.putNull("timer");
            return message;
        }
        ObjectNode node = message.putObject("timer").put("run", timer.run().toString());
        if (timer.countdown() != null) {
            Countdown countdown = timer.countdown();
            String state = countdown.ended(now) ? "ended" : countdown.state() == Countdown.State.PAUSED ? "paused"
                    : "running";
            node.put("mode", "countdown")
                .put("state", state)
                .put("durationMs", countdown.duration().toMillis())
                .put("remainingMs", countdown.remaining(now).toMillis());
            if (countdown.endsAt() != null) {
                node.put("endsAt", countdown.endsAt().toEpochMilli());
            }
            else {
                node.putNull("endsAt");
            }
        }
        else {
            Stopwatch stopwatch = timer.stopwatch();
            node.put("mode", "stopwatch")
                .put("state", stopwatch.state() == Stopwatch.State.PAUSED ? "paused" : "running")
                .put("elapsedMs", stopwatch.elapsed(now).toMillis());
            if (stopwatch.since() != null) {
                node.put("since", stopwatch.since().toEpochMilli());
            }
            else {
                node.putNull("since");
            }
        }
        return message;
    }

    /** The board's timer as it is now, with the server's time to count from. */
    private static ObjectNode timerMessage(Room room, Connection by, Long seq, Instant now) {
        ObjectNode message = message("timer");
        if (by != null) {
            message.put("by", by.id);
        }
        if (seq != null) {
            message.put("seq", seq);
        }
        message.put("now", now.toEpochMilli());
        return putTimer(message, room.timer, now);
    }

    private static ObjectNode putTimer(ObjectNode message, BoardTimer timer, Instant now) {
        if (timer == null || timer.forgotten(now)) {
            message.putNull("timer");
            return message;
        }
        Countdown countdown = timer.countdown();
        String state = countdown.ended(now) ? "ended" : countdown.state() == Countdown.State.PAUSED ? "paused"
                : "running";
        ObjectNode node = message.putObject("timer")
            .put("run", countdown.run().toString())
            .put("state", state)
            .put("durationMs", countdown.duration().toMillis())
            .put("remainingMs", countdown.remaining(now).toMillis());
        if (countdown.endsAt() != null) {
            node.put("endsAt", countdown.endsAt().toEpochMilli());
        }
        else {
            node.putNull("endsAt");
        }
        ObjectNode starter = node.putObject("startedBy").put("name", timer.startedByName());
        if (timer.startedBy() != null) {
            starter.put("accountId", timer.startedBy().toString());
        }
        else {
            starter.putNull("accountId");
        }
        return message;
    }

    private static ObjectNode reactions(String by, Long seq, List<ElementReactions.Reaction> reactions) {
        ObjectNode message = message("reactions").put("by", by);
        if (seq != null) {
            message.put("seq", seq);
        }
        return putReactions(message, reactions);
    }

    /** The comments on these elements, all of them: an element with none listed has none. */
    private static ObjectNode comments(String by, Long seq, List<UUID> elements,
            List<ElementComments.Comment> comments) {
        ObjectNode message = message("comments").put("by", by);
        if (seq != null) {
            message.put("seq", seq);
        }
        ArrayNode ids = message.putArray("elements");
        elements.forEach((element) -> ids.add(element.toString()));
        return putComments(message, comments);
    }

    private static ObjectNode putComments(ObjectNode message, List<ElementComments.Comment> comments) {
        ArrayNode list = message.putArray("comments");
        for (ElementComments.Comment comment : comments) {
            list.addObject()
                .put("id", comment.id().toString())
                .put("element", comment.elementId().toString())
                .put("accountId", comment.accountId().toString())
                .put("name", comment.name())
                .put("text", comment.text())
                .put("at", comment.createdAt().toEpochMilli());
        }
        return message;
    }

    private static ObjectNode putReactions(ObjectNode message, List<ElementReactions.Reaction> reactions) {
        ArrayNode list = message.putArray("reactions");
        for (ElementReactions.Reaction reaction : reactions) {
            ObjectNode node = list.addObject()
                .put("element", reaction.elementId().toString())
                .put("emoji", reaction.emoji());
            ArrayNode people = node.putArray("people");
            for (ElementReactions.Reactor person : reaction.people()) {
                ObjectNode reactor = people.addObject()
                    .put("accountId", person.guest() ? null : person.accountId().toString())
                    .put("name", person.name());
                if (person.guest()) {
                    // As in the people on the board: a guest is known by their guest id.
                    reactor.put("guest", true).put("guestId", person.guestId().toString());
                }
            }
        }
        return message;
    }

    private static ObjectNode parking(String by, Long seq, List<ElementParkings.Lot> lots) {
        ObjectNode message = message("parking").put("by", by);
        if (seq != null) {
            message.put("seq", seq);
        }
        ArrayNode list = message.putArray("lots");
        lots.forEach((lot) -> putLot(list.addObject(), lot));
        return message;
    }

    /** Every lot of the board with somebody in it; lots that are not listed are empty. */
    private static ObjectNode putParkings(ObjectNode message, List<ElementParkings.Lot> lots) {
        ArrayNode list = message.putArray("parkings");
        lots.forEach((lot) -> putLot(list.addObject(), lot));
        return message;
    }

    private static void putLot(ObjectNode node, ElementParkings.Lot lot) {
        node.put("element", lot.elementId().toString());
        ArrayNode people = node.putArray("people");
        lot.people()
            .forEach((person) -> people.addObject()
                .put("accountId", person.accountId().toString())
                .put("name", person.name()));
    }

    private static ObjectNode person(ObjectNode node, Connection connection) {
        node.put("id", connection.id)
            .put("accountId", connection.guest() ? null : connection.accountId.toString())
            .put("name", connection.name)
            .put("picture", connection.picture)
            .put("color", connection.colour);
        if (connection.guest()) {
            // Not an account: the same guest on several tabs is known by this id.
            node.put("guest", true).put("guestId", connection.guestId.toString());
        }
        return node;
    }

    private static ObjectNode json(Element element) {
        ObjectNode node = JSON.createObjectNode().put("id", element.id().toString()).put("version", element.version());
        if (element.deleted()) {
            return node.put("deleted", true);
        }
        node.put("type", element.type()).put("z", element.z());
        node.set("data", element.data());
        return node;
    }

    private static ObjectNode message(String type) {
        return JSON.createObjectNode().put("type", type);
    }

    private void sendToAll(Room room, ObjectNode message) {
        TextMessage text = new TextMessage(JSON.writeValueAsString(message));
        room.connections.forEach((connection) -> send(connection, text));
    }

    private void sendToOthers(Room room, Connection except, ObjectNode message) {
        TextMessage text = new TextMessage(JSON.writeValueAsString(message));
        room.connections.forEach((connection) -> {
            if (connection != except) {
                send(connection, text);
            }
        });
    }

    private void send(Connection connection, ObjectNode message) {
        send(connection, new TextMessage(JSON.writeValueAsString(message)));
    }

    private void send(Connection connection, TextMessage message) {
        if (connection.socket == null) {
            connection.told.add(JSON.readTree(message.getPayload()));
            return;
        }
        try {
            connection.socket.sendMessage(message);
        }
        catch (IOException | RuntimeException ex) {
            // The browser is gone or too slow to follow. It connects again and starts afresh.
            log.debug("Closing a connection to board {} that could not be written to.", connection.boardId, ex);
            close(connection.socket, CloseStatus.SESSION_NOT_RELIABLE);
        }
    }

    private static void close(WebSocketSession socket, CloseStatus status) {
        try {
            socket.close(status);
        }
        catch (IOException | RuntimeException ex) {
            // Closed already.
        }
    }
}
