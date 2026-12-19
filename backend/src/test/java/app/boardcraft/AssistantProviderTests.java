package app.boardcraft;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;

import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.ai.chat.messages.SystemMessage;
import org.springframework.ai.chat.messages.UserMessage;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.model.MessageAggregator;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.ai.model.tool.ToolCallingManager;
import org.springframework.ai.tool.ToolCallback;
import org.springframework.ai.tool.definition.ToolDefinition;
import org.springframework.beans.factory.annotation.Autowired;

import app.boardcraft.assistant.AssistantKeys.Key;
import app.boardcraft.assistant.AssistantModels;
import app.boardcraft.assistant.Provider;
import app.boardcraft.mcp.BoardToolCatalog;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The libraries of the model providers, as the assistant uses them, with the real tools of a board (#334). A local
 * server stands in for each provider: it shows that a request with every tool can be built and sent, and that a
 * round with a tool call and the round after it are understood. What the real provider thinks of a request it
 * cannot show.
 */
class AssistantProviderTests extends IntegrationTest {

    @Autowired
    private List<AssistantModels> models;

    @Autowired
    private BoardToolCatalog catalog;

    private HttpServer server;

    /** What the libraries sent, oldest first. */
    private final List<String> sent = new ArrayList<>();

    /** What the provider answers, round after round. */
    private final List<String> answers = new ArrayList<>();

    @BeforeEach
    void startProvider() throws IOException {
        this.server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        this.server.createContext("/", (exchange) -> {
            this.sent.add(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
            byte[] answer = this.answers.get(Math.min(this.sent.size(), this.answers.size()) - 1)
                .getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "text/event-stream");
            exchange.sendResponseHeaders(200, answer.length);
            exchange.getResponseBody().write(answer);
            exchange.close();
        });
        this.server.start();
    }

    @AfterEach
    void stopProvider() {
        this.server.stop(0);
    }

    @Test
    void claudeTakesEveryToolAndAToolCall() {
        String start = """
                {"type":"message_start","message":{"id":"msg_1","type":"message","role":"assistant",\
                "model":"claude-opus-5-5","content":[],"stop_reason":null,"stop_sequence":null,\
                "usage":{"input_tokens":10,"output_tokens":1}}}""";
        this.answers.add(events(true, start,
                """
                        {"type":"content_block_start","index":0,"content_block":{"type":"thinking","thinking":"","signature":""}}""",
                """
                        {"type":"content_block_delta","index":0,"delta":{"type":"signature_delta","signature":"sig"}}""",
                """
                        {"type":"content_block_stop","index":0}""",
                """
                        {"type":"content_block_start","index":1,"content_block":{"type":"tool_use","id":"toolu_1","name":"create_elements","input":{}}}""",
                """
                        {"type":"content_block_delta","index":1,"delta":{"type":"input_json_delta","partial_json":"{\\"elements\\":[{\\"type\\":\\"note\\"}]}"}}""",
                """
                        {"type":"content_block_stop","index":1}""",
                """
                        {"type":"message_delta","delta":{"stop_reason":"tool_use","stop_sequence":null},"usage":{"output_tokens":20}}""",
                """
                        {"type":"message_stop"}"""));
        this.answers.add(events(true, start, """
                {"type":"content_block_start","index":0,"content_block":{"type":"text","text":""}}""", """
                {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"Done."}}""", """
                {"type":"content_block_stop","index":0}""", """
                {"type":"message_delta","delta":{"stop_reason":"end_turn","stop_sequence":null},"usage":{"output_tokens":5}}""",
                """
                        {"type":"message_stop"}"""));

        assertThat(twoRounds(Provider.ANTHROPIC, "claude-opus-5-5")).isEqualTo("Done.");

        assertThat(this.sent).hasSize(2);
        assertThat(this.sent.get(0)).contains("\"name\":\"create_elements\"").contains("\"thinking\":{\"type\":\"adaptive\"}");
        // The thinking of the first round goes back with its signature, and the result of the tool with it.
        assertThat(this.sent.get(1)).contains("\"signature\":\"sig\"").contains("\"tool_result\"");
    }

    @Test
    void geminiTakesEveryToolAndAToolCall() {
        this.answers.add(events(false, """
                {"candidates":[{"content":{"role":"model","parts":[{"functionCall":{"name":"create_elements",\
                "args":{"elements":[{"type":"note"}]}},"thoughtSignature":"c2ln"}]},"finishReason":"STOP"}],\
                "usageMetadata":{"promptTokenCount":10,"candidatesTokenCount":5}}"""));
        this.answers.add(events(false, """
                {"candidates":[{"content":{"role":"model","parts":[{"text":"Done."}]},"finishReason":"STOP"}],\
                "usageMetadata":{"promptTokenCount":10,"candidatesTokenCount":5}}"""));

        assertThat(twoRounds(Provider.GEMINI, "gemini-3-pro")).isEqualTo("Done.");

        assertThat(this.sent).hasSize(2);
        // Gemini takes no references in the schema of a tool: the ends of an arrow are written out.
        assertThat(this.sent.get(0)).contains("create_elements").contains("An element (id or ref")
            .doesNotContain("$ref").doesNotContain("$defs")
            // Nor a fixed choice of numbers.
            .contains("One of 20, 40, 60, 80, 100.");
        assertThat(this.sent.get(1)).contains("functionResponse").contains("c2ln");
    }

    @Test
    void anOpenAiCompatibleServerTakesEveryToolAndAToolCall() {
        this.answers.add(events(false, """
                {"id":"c1","object":"chat.completion.chunk","created":1,"model":"m","choices":[{"index":0,"delta":\
                {"role":"assistant","tool_calls":[{"index":0,"id":"call_1","type":"function","function":\
                {"name":"create_elements","arguments":"{\\"elements\\":[{\\"type\\":\\"note\\"}]}"}}]},"finish_reason":null}]}""",
                """
                        {"id":"c1","object":"chat.completion.chunk","created":1,"model":"m","choices":[{"index":0,"delta":{},"finish_reason":"tool_calls"}]}""",
                "[DONE]"));
        this.answers.add(events(false, """
                {"id":"c2","object":"chat.completion.chunk","created":1,"model":"m","choices":[{"index":0,"delta":\
                {"role":"assistant","content":"Done."},"finish_reason":null}]}""", """
                {"id":"c2","object":"chat.completion.chunk","created":1,"model":"m","choices":[{"index":0,"delta":{},"finish_reason":"stop"}]}""",
                "[DONE]"));

        assertThat(twoRounds(Provider.CUSTOM, "llama")).isEqualTo("Done.");

        assertThat(this.sent).hasSize(2);
        assertThat(this.sent.get(0)).contains("create_elements").doesNotContain("$ref");
        assertThat(this.sent.get(1)).contains("call_1");
    }

    /** A stream of events as the providers send them; Claude names each event. */
    private static String events(boolean named, String... events) {
        StringBuilder stream = new StringBuilder();
        for (String event : events) {
            String data = event.strip();
            if (named) {
                String type = data.substring(data.indexOf("\"type\":\"") + 8);
                stream.append("event: ").append(type, 0, type.indexOf('"')).append('\n');
            }
            stream.append("data: ").append(data).append("\n\n");
        }
        return stream.toString();
    }

    /**
     * Asks a provider as the assistant does, with every tool of a board: a round in which the model calls a tool,
     * and the round with the tool's result. Returns the words of the last round.
     */
    private String twoRounds(Provider provider, String model) {
        AssistantModels real = this.models.stream()
            .filter((candidate) -> !(candidate instanceof ScriptedModels))
            .findFirst()
            .orElseThrow();
        List<String> called = new ArrayList<>();
        List<ToolCallback> tools = new ArrayList<>();
        this.catalog.forBoard(UUID.randomUUID()).forEach((tool) -> tools.add(new ToolCallback() {
            @Override
            public ToolDefinition getToolDefinition() {
                return ToolDefinition.builder()
                    .name(tool.name())
                    .description(tool.description())
                    .inputSchema(tool.schema().toString())
                    .build();
            }

            @Override
            public String call(String input) {
                called.add(tool.name() + " " + input);
                return "{\"created\":[\"a\"]}";
            }
        }));
        String address = "http://127.0.0.1:" + this.server.getAddress().getPort();
        AssistantModels.Session session = real.open(new Key("board:test", provider, address, model, "secret"), tools);
        Prompt prompt = new Prompt(List.of(new SystemMessage("You edit a board."), new UserMessage("Add a note.")),
                session.options());
        ChatResponse first = round(session, prompt);
        assertThat(first.hasToolCalls()).isTrue();
        var result = ToolCallingManager.builder().build().executeToolCalls(prompt, first);
        assertThat(called).containsExactly("create_elements {\"elements\":[{\"type\":\"note\"}]}");
        ChatResponse second = round(session, new Prompt(result.conversationHistory(), session.options()));
        assertThat(second.hasToolCalls()).isFalse();
        return second.getResult().getOutput().getText();
    }

    private static ChatResponse round(AssistantModels.Session session, Prompt prompt) {
        AtomicReference<ChatResponse> whole = new AtomicReference<>();
        new MessageAggregator().aggregate(session.model().stream(prompt), whole::set).blockLast();
        return whole.get();
    }

}
