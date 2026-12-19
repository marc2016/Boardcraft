package app.boardcraft;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import app.boardcraft.assistant.AssistantFailure;
import app.boardcraft.assistant.AssistantKeys.Key;
import app.boardcraft.assistant.Provider;
import app.boardcraft.assistant.Speech;
import app.boardcraft.assistant.Transcriber;
import app.boardcraft.web.ApiException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Spoken requests to the assistant (change assistant-voice-input, #329). The speech provider is scripted. */
class AssistantSpeechTests extends IntegrationTest {

    private static final String KEY = "sk-test-0123456789abcdef";

    @Autowired
    ScriptedTranscriber transcriber;

    @Autowired
    List<Transcriber> transcribers;

    @BeforeEach
    void nothingHeard() {
        this.transcriber.heard.clear();
        this.transcriber.says = "";
    }

    @Test
    void aBoardOnClaudeHearsOnlyWithTheServersSpeechService() {
        Browser admin = signedIn("admin@example.com");
        Browser ada = signedIn("ada@example.com");
        String board = boardWithKey(ada, "anthropic", "claude-opus-5-5");
        assertThat(ada.get(assistantOf(board)).<Boolean>read("$.voice")).isFalse();
        assertThat(speak(ada, board, wav(1), "de").status()).isEqualTo(409);

        Map<String, String> service = Map.of("provider", "custom", "key", KEY, "address", "http://whisper:8000/v1/",
                "model", "whisper-1");
        assertThat(ada.put("/api/admin/assistant/speech", service).status()).isEqualTo(403);
        assertThat(admin.put("/api/admin/assistant/speech", Map.of("provider", "openai", "key", "wrong-key-0123",
                "model", "whisper-1")).<String>read("$.code")).isEqualTo("key_refused");
        assertThat(admin.put("/api/admin/assistant/speech", Map.of("provider", "anthropic", "key", KEY, "model", "m"))
            .status()).isEqualTo(400);
        assertThat(admin.get("/api/admin/assistant").<Object>read("$.speech")).isNull();

        Browser.Response stored = admin.put("/api/admin/assistant/speech", service);

        assertThat(stored.status()).isEqualTo(200);
        assertThat(stored.<String>read("$.speech.address")).isEqualTo("http://whisper:8000/v1");
        assertThat(stored.<String>read("$.speech.lastFour")).isEqualTo("cdef");
        assertThat(stored.body()).doesNotContain(KEY);
        // The service was tried with a moment of silence before it was stored.
        assertThat(this.transcriber.heard).hasSize(1);
        assertThat(ada.get(assistantOf(board)).<Boolean>read("$.voice")).isTrue();

        this.transcriber.says = "Sortiere die Zettel in drei Gruppen.";
        Browser.Response said = speak(ada, board, wav(2), "de");

        assertThat(said.status()).isEqualTo(200);
        assertThat(said.<String>read("$.text")).isEqualTo("Sortiere die Zettel in drei Gruppen.");
        ScriptedTranscriber.Heard heard = this.transcriber.heard.get(1);
        assertThat(heard.key().scope()).isEqualTo("speech");
        assertThat(heard.key().model()).isEqualTo("whisper-1");
        assertThat(heard.language()).isEqualTo("de");
        // A language the interface does not speak is no hint.
        speak(ada, board, wav(1), "xx");
        assertThat(this.transcriber.heard.get(2).language()).isNull();

        assertThat(admin.delete("/api/admin/assistant/speech").<Object>read("$.speech")).isNull();
        assertThat(ada.get(assistantOf(board)).<Boolean>read("$.voice")).isFalse();
    }

    @Test
    void geminiOpenAiAndMistralTranscribeWithTheBoardsOwnKey() {
        Browser ada = signedIn("ada@example.com");
        String gemini = boardWithKey(ada, "gemini", "gemini-3-flash");
        String openAi = boardWithKey(ada, "openai", "gpt-5");
        assertThat(ada.get(assistantOf(gemini)).<Boolean>read("$.voice")).isTrue();
        this.transcriber.says = "Add a note.";

        assertThat(speak(ada, gemini, wav(1), "en").<String>read("$.text")).isEqualTo("Add a note.");
        assertThat(speak(ada, openAi, wav(1), "en").status()).isEqualTo(200);

        assertThat(this.transcriber.heard.get(0).key().provider()).isEqualTo(Provider.GEMINI);
        assertThat(this.transcriber.heard.get(0).key().model()).isEqualTo("gemini-3-flash");
        assertThat(this.transcriber.heard.get(1).key().model()).isEqualTo("gpt-4o-mini-transcribe");
    }

    @Test
    void onlyAShortWavOfAMemberIsTakenAndNotTooOften() {
        Browser ada = signedIn("ada@example.com");
        Browser eve = signedIn("eve@example.com");
        String board = boardWithKey(ada, "gemini", "gemini-3-flash");

        assertThat(speak(eve, board, wav(1), "en").status()).isEqualTo(404);
        assertThat(speak(ada, board, "not a recording, but long enough to be looked at closely".getBytes(), "en")
            .<String>read("$.code")).isEqualTo("bad_audio");
        assertThat(speak(ada, board, wav(125), "en").<String>read("$.code")).isEqualTo("bad_audio");
        assertThat(ada.postBytes(assistantOf(board) + "/transcription", wav(1), "audio/webm").status()).isEqualTo(415);
        assertThat(this.transcriber.heard).isEmpty();

        for (int i = 0; i < 30; i++) {
            assertThat(speak(ada, board, wav(1), "en").status()).isEqualTo(200);
        }
        Browser.Response refused = speak(ada, board, wav(1), "en");
        assertThat(refused.status()).isEqualTo(429);
        assertThat(refused.<String>read("$.code")).isEqualTo("voice_limit_reached");
        // The recording is nowhere on the server afterwards.
        assertThat(this.jdbc.sql("SELECT count(*) FROM assistant_turns").query(Long.class).single()).isZero();
    }

    @Test
    void aWavIsReadForItsLength() {
        assertThat(Speech.seconds(wav(3))).isEqualTo(3.0);
        byte[] stereo = wav(1);
        stereo[22] = 2;
        assertThatThrownBy(() -> Speech.seconds(stereo)).isInstanceOf(ApiException.class);
        assertThatThrownBy(() -> Speech.seconds(new byte[10])).isInstanceOf(ApiException.class);
    }

    @Test
    void theProvidersAreAskedInTheirOwnWay() throws IOException {
        Transcriber real = this.transcribers.stream().filter((one) -> !(one instanceof ScriptedTranscriber)).findFirst().orElseThrow();
        List<String> sent = new ArrayList<>();
        List<String> paths = new ArrayList<>();
        int[] status = { 200 };
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/", (exchange) -> {
            paths.add(exchange.getRequestURI().getPath());
            sent.add(exchange.getRequestHeaders().getFirst("Content-Type") + "\n"
                    + new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.ISO_8859_1));
            String path = exchange.getRequestURI().getPath();
            byte[] answer = (path.contains("generateContent") ? """
                    {"candidates":[{"content":{"role":"model","parts":[{"text":"thinking","thought":true},\
                    {"text":" Füge einen Zettel hinzu. "}]}}]}"""
                    : """
                            {"text":"Add a note."}""").getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(status[0], answer.length);
            exchange.getResponseBody().write(answer);
            exchange.close();
        });
        server.start();
        try {
            String address = "http://127.0.0.1:" + server.getAddress().getPort();

            assertThat(real.transcribe(new Key("speech", Provider.GEMINI, address, "gemini-3-flash", KEY), wav(1), "de"))
                .isEqualTo("Füge einen Zettel hinzu.");
            assertThat(paths.get(0)).isEqualTo("/models/gemini-3-flash:generateContent");
            assertThat(sent.get(0)).contains("\"mime_type\":\"audio/wav\"").contains("probably speaks German");

            assertThat(real.transcribe(new Key("speech", Provider.CUSTOM, address + "/v1", "whisper-1", ""), wav(1), "en"))
                .isEqualTo("Add a note.");
            assertThat(paths.get(1)).isEqualTo("/v1/audio/transcriptions");
            assertThat(sent.get(1)).startsWith("multipart/form-data; boundary=")
                .contains("name=\"model\"\r\n\r\nwhisper-1")
                .contains("name=\"language\"\r\n\r\nen")
                .contains("filename=\"request.wav\"")
                .contains("RIFF");

            status[0] = 401;
            assertThatThrownBy(() -> real.transcribe(new Key("speech", Provider.CUSTOM, address, "whisper-1", KEY), wav(1), null))
                .isInstanceOfSatisfying(AssistantFailure.class,
                        (failure) -> assertThat(failure.code()).isEqualTo(AssistantFailure.Code.KEY_REFUSED));
        }
        finally {
            server.stop(0);
        }
    }

    private Browser.Response speak(Browser browser, String board, byte[] audio, String language) {
        return browser.postBytes(assistantOf(board) + "/transcription?language=" + language, audio, "audio/wav");
    }

    private static String assistantOf(String board) {
        return "/api/boards/" + board + "/assistant";
    }

    private String boardWithKey(Browser owner, String provider, String model) {
        String board = createBoard(owner, "Plan");
        assertThat(owner.put(assistantOf(board) + "/key", Map.of("provider", provider, "key", KEY, "model", model))
            .status()).isEqualTo(200);
        return board;
    }

    /** A silent recording as the browser sends it: 16 kHz, one channel, 16 bit. */
    static byte[] wav(int seconds) {
        int samples = 16_000 * seconds;
        ByteBuffer wav = ByteBuffer.allocate(44 + samples * 2).order(ByteOrder.LITTLE_ENDIAN);
        wav.put("RIFF".getBytes(StandardCharsets.US_ASCII)).putInt(36 + samples * 2);
        wav.put("WAVEfmt ".getBytes(StandardCharsets.US_ASCII)).putInt(16);
        wav.putShort((short) 1).putShort((short) 1).putInt(16_000).putInt(32_000).putShort((short) 2).putShort((short) 16);
        wav.put("data".getBytes(StandardCharsets.US_ASCII)).putInt(samples * 2);
        return wav.array();
    }
}
