package app.boardcraft.whiteboard;

import java.security.Principal;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.http.server.ServletServerHttpRequest;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;
import org.springframework.web.socket.handler.ConcurrentWebSocketSessionDecorator;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import org.springframework.web.socket.server.HandshakeInterceptor;

import app.boardcraft.boards.BoardAccess;
import app.boardcraft.boards.GuestLinks;
import app.boardcraft.boards.GuestLinks.Visitor;
import app.boardcraft.boards.Role;
import app.boardcraft.config.BoardcraftSettings;
import app.boardcraft.security.AccountAuthentication;
import app.boardcraft.web.ApiException;
import app.boardcraft.whiteboard.BoardRooms.Connection;

/**
 * The live connection of a board: {@code /ws/boards/<id>}. Only a signed-in
 * member gets one, and only from a page of this instance. The security
 * configuration has already turned away requests without a session.
 */
@Configuration(proxyBeanMethods = false)
@EnableWebSocket
class BoardSocket implements WebSocketConfigurer {

    /** The largest message a browser may send. */
    static final int MAX_MESSAGE_SIZE = 512 * 1024;

    /** How much may wait to be sent to a slow browser before its connection is closed. */
    private static final int SEND_BUFFER_SIZE = 16 * 1024 * 1024;

    private static final int SEND_TIME_LIMIT_MILLIS = 15_000;

    private static final String PATH = "/ws/boards/";

    private static final String BOARD = "board";

    private static final String ACCOUNT = "account";

    private static final String HTTP_SESSION = "httpSession";

    private static final String CONNECTION = "connection";

    private static final String GUEST_PATH = "/ws/guest/";

    private static final String GUEST = "guest";

    private static final String GUEST_NAME = "guestName";

    private static final String GUEST_ROLE = "guestRole";

    private final BoardRooms rooms;

    private final BoardAccess access;

    private final BoardcraftSettings settings;

    private final GuestLinks guests;

    BoardSocket(BoardRooms rooms, BoardAccess access, BoardcraftSettings settings, GuestLinks guests) {
        this.guests = guests;
        this.rooms = rooms;
        this.access = access;
        this.settings = settings;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        // The origin is checked by the handshake below, against the address of this instance.
        registry.addHandler(new Handler(), PATH + "*").addInterceptors(new Handshake()).setAllowedOriginPatterns("*");
        registry.addHandler(new Handler(), GUEST_PATH + "*")
            .addInterceptors(new GuestHandshake())
            .setAllowedOriginPatterns("*");
    }

    private final class Handshake implements HandshakeInterceptor {

        @Override
        public boolean beforeHandshake(ServerHttpRequest request, ServerHttpResponse response,
                WebSocketHandler handler, Map<String, Object> attributes) {
            // Browsers always name the page that opens a WebSocket. Another site could
            // open one with the person's cookies, so only this instance's own pages may.
            String origin = request.getHeaders().getOrigin();
            if (origin != null && !origin.equals(BoardSocket.this.settings.origin())) {
                response.setStatusCode(HttpStatus.FORBIDDEN);
                return false;
            }
            Principal principal = request.getPrincipal();
            HttpSession session = request instanceof ServletServerHttpRequest servlet
                    ? servlet.getServletRequest().getSession(false) : null;
            if (!(principal instanceof AccountAuthentication authentication) || session == null) {
                response.setStatusCode(HttpStatus.UNAUTHORIZED);
                return false;
            }
            try {
                UUID boardId = UUID.fromString(request.getURI().getPath().substring(PATH.length()));
                UUID accountId = authentication.getPrincipal().id();
                BoardSocket.this.access.require(boardId, accountId, Role.VIEWER);
                attributes.put(BOARD, boardId);
                attributes.put(ACCOUNT, accountId);
                attributes.put(HTTP_SESSION, session.getId());
                return true;
            }
            catch (IllegalArgumentException | ApiException ex) {
                // Not a member, in the trash or never there: all the same to the person.
                response.setStatusCode(HttpStatus.NOT_FOUND);
                return false;
            }
        }

        @Override
        public void afterHandshake(ServerHttpRequest request, ServerHttpResponse response, WebSocketHandler handler,
                Exception exception) {
        }
    }

    /**
     * The live connection of a guest (#13): {@code /ws/guest/<token>}. Nobody is
     * signed in here; the cookie of the link names the guest.
     */
    private final class GuestHandshake implements HandshakeInterceptor {

        @Override
        public boolean beforeHandshake(ServerHttpRequest request, ServerHttpResponse response,
                WebSocketHandler handler, Map<String, Object> attributes) {
            String origin = request.getHeaders().getOrigin();
            if (origin != null && !origin.equals(BoardSocket.this.settings.origin())) {
                response.setStatusCode(HttpStatus.FORBIDDEN);
                return false;
            }
            if (!(request instanceof ServletServerHttpRequest servlet)) {
                response.setStatusCode(HttpStatus.NOT_FOUND);
                return false;
            }
            String token = request.getURI().getPath().substring(GUEST_PATH.length());
            Optional<Visitor> visitor = BoardSocket.this.guests.find(token)
                .flatMap((link) -> BoardSocket.this.guests.visitor(token,
                        cookie(servlet.getServletRequest(), link.cookie())));
            if (visitor.isEmpty()) {
                // A link that ended, a guest who was removed or never joined: all the same here.
                response.setStatusCode(HttpStatus.NOT_FOUND);
                return false;
            }
            attributes.put(BOARD, visitor.get().link().boardId());
            attributes.put(GUEST, visitor.get().guestId());
            attributes.put(GUEST_NAME, visitor.get().name());
            attributes.put(GUEST_ROLE, visitor.get().link().role());
            return true;
        }

        @Override
        public void afterHandshake(ServerHttpRequest request, ServerHttpResponse response, WebSocketHandler handler,
                Exception exception) {
        }

        private static String cookie(HttpServletRequest request, String name) {
            Cookie[] cookies = request.getCookies();
            if (cookies != null) {
                for (Cookie cookie : cookies) {
                    if (cookie.getName().equals(name)) {
                        return cookie.getValue();
                    }
                }
            }
            return null;
        }
    }

    private final class Handler extends TextWebSocketHandler {

        @Override
        public void afterConnectionEstablished(WebSocketSession session) {
            session.setTextMessageSizeLimit(MAX_MESSAGE_SIZE);
            Map<String, Object> attributes = session.getAttributes();
            WebSocketSession decorated = new ConcurrentWebSocketSessionDecorator(session, SEND_TIME_LIMIT_MILLIS,
                    SEND_BUFFER_SIZE);
            Connection connection = attributes.get(GUEST) instanceof UUID guestId
                    ? BoardSocket.this.rooms.joinGuest(decorated, (UUID) attributes.get(BOARD), guestId,
                            (String) attributes.get(GUEST_NAME), (Role) attributes.get(GUEST_ROLE))
                    : BoardSocket.this.rooms.join(decorated, (UUID) attributes.get(BOARD),
                            (UUID) attributes.get(ACCOUNT), (String) attributes.get(HTTP_SESSION));
            if (connection != null) {
                attributes.put(CONNECTION, connection);
            }
        }

        @Override
        protected void handleTextMessage(WebSocketSession session, TextMessage message) {
            if (session.getAttributes().get(CONNECTION) instanceof Connection connection) {
                BoardSocket.this.rooms.handle(connection, message.getPayload());
            }
        }

        @Override
        public void handleTransportError(WebSocketSession session, Throwable exception) {
            left(session);
        }

        @Override
        public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
            left(session);
        }

        private void left(WebSocketSession session) {
            if (session.getAttributes().remove(CONNECTION) instanceof Connection connection) {
                BoardSocket.this.rooms.leave(connection);
            }
        }
    }
}
