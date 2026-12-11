package app.boardcraft;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.WebSocket;
import java.net.http.WebSocketHandshakeException;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionException;
import java.util.concurrent.CompletionStage;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.TimeUnit;

import com.jayway.jsonpath.JsonPath;
import tools.jackson.databind.json.JsonMapper;

/**
 * The live connection of a board as a browser tab holds it. Messages from the
 * server are collected; a test takes them by type, in the order they came.
 */
final class Socket implements WebSocket.Listener, AutoCloseable {

    /** The origin a page of the instance under test reports. */
    static final String OWN_ORIGIN = "http://localhost:8080";

    private static final Duration PATIENCE = Duration.ofSeconds(5);

    private static final JsonMapper JSON = JsonMapper.builder().build();

    /** Every socket a test opened, so that they can be closed after it. */
    private static final List<Socket> OPEN = new CopyOnWriteArrayList<>();

    private final List<String> waiting = new ArrayList<>();

    private final StringBuilder partial = new StringBuilder();

    private final CompletableFuture<Integer> closed = new CompletableFuture<>();

    private WebSocket socket;

    private long seq;

    static Socket open(URI uri, String cookies, String origin) {
        Socket listener = new Socket();
        listener.socket = builder(cookies, origin).buildAsync(uri, listener).join();
        OPEN.add(listener);
        return listener;
    }

    static int status(URI uri, String cookies, String origin) {
        try {
            builder(cookies, origin).buildAsync(uri, new WebSocket.Listener() {
            }).join().abort();
            return 101;
        }
        catch (CompletionException ex) {
            if (ex.getCause() instanceof WebSocketHandshakeException refused) {
                return refused.getResponse().statusCode();
            }
            throw ex;
        }
    }

    static void closeAll() {
        OPEN.forEach(Socket::close);
        OPEN.clear();
    }

    private static WebSocket.Builder builder(String cookies, String origin) {
        WebSocket.Builder builder = HttpClient.newHttpClient().newWebSocketBuilder();
        if (!cookies.isEmpty()) {
            builder.header("Cookie", cookies);
        }
        if (origin != null) {
            builder.header("Origin", origin);
        }
        return builder;
    }

    // ---- Sending ------------------------------------------------------------------

    /** Sends a change with the next sequence number and returns that number. */
    long send(String type, Map<String, Object> fields) {
        Map<String, Object> message = new java.util.LinkedHashMap<>(fields);
        message.put("type", type);
        message.put("seq", ++this.seq);
        sendRaw(JSON.writeValueAsString(message));
        return this.seq;
    }

    long put(Map<String, Object>... elements) {
        return send("put", Map.of("elements", List.of(elements)));
    }

    long delete(String... ids) {
        return send("delete", Map.of("ids", List.of(ids)));
    }

    void sendRaw(String text) {
        this.socket.sendText(text, true).join();
    }

    // ---- Receiving ----------------------------------------------------------------

    /** The next message of this type, waiting for it if need be. Earlier messages of other types stay. */
    String next(String type) {
        long deadline = System.nanoTime() + PATIENCE.toNanos();
        synchronized (this.waiting) {
            while (true) {
                for (int i = 0; i < this.waiting.size(); i++) {
                    if (type.equals(JsonPath.read(this.waiting.get(i), "$.type"))) {
                        return this.waiting.remove(i);
                    }
                }
                long left = deadline - System.nanoTime();
                if (left <= 0) {
                    throw new AssertionError("No message of type \"" + type + "\" arrived. Waiting: " + this.waiting);
                }
                try {
                    TimeUnit.NANOSECONDS.timedWait(this.waiting, left);
                }
                catch (InterruptedException ex) {
                    Thread.currentThread().interrupt();
                    throw new IllegalStateException(ex);
                }
            }
        }
    }

    /** Whether a message of this type arrives within a moment. */
    boolean receives(String type, Duration within) {
        long deadline = System.nanoTime() + within.toNanos();
        synchronized (this.waiting) {
            while (true) {
                if (this.waiting.stream().anyMatch((message) -> type.equals(JsonPath.read(message, "$.type")))) {
                    return true;
                }
                long left = deadline - System.nanoTime();
                if (left <= 0) {
                    return false;
                }
                try {
                    TimeUnit.NANOSECONDS.timedWait(this.waiting, left);
                }
                catch (InterruptedException ex) {
                    Thread.currentThread().interrupt();
                    return false;
                }
            }
        }
    }

    /** The code with which the server closed the connection, waiting for it if need be. */
    int closeCode() {
        try {
            return this.closed.get(PATIENCE.toMillis(), TimeUnit.MILLISECONDS);
        }
        catch (Exception ex) {
            throw new AssertionError("The connection was not closed.", ex);
        }
    }

    @Override
    public void close() {
        if (!this.closed.isDone()) {
            this.socket.abort();
        }
    }

    @Override
    public CompletionStage<?> onText(WebSocket webSocket, CharSequence data, boolean last) {
        this.partial.append(data);
        if (last) {
            synchronized (this.waiting) {
                this.waiting.add(this.partial.toString());
                this.waiting.notifyAll();
            }
            this.partial.setLength(0);
        }
        webSocket.request(1);
        return null;
    }

    @Override
    public CompletionStage<?> onClose(WebSocket webSocket, int statusCode, String reason) {
        this.closed.complete(statusCode);
        return null;
    }

    @Override
    public void onError(WebSocket webSocket, Throwable error) {
        this.closed.completeExceptionally(error);
    }
}
