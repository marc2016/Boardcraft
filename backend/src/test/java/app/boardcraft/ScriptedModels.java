package app.boardcraft;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.function.Function;

import org.springframework.ai.chat.messages.AssistantMessage;
import org.springframework.ai.chat.messages.Message;
import org.springframework.ai.chat.messages.ToolResponseMessage;
import org.springframework.ai.chat.metadata.ChatResponseMetadata;
import org.springframework.ai.chat.metadata.DefaultUsage;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.model.Generation;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.ai.model.tool.ToolCallingChatOptions;
import org.springframework.ai.tool.ToolCallback;
import reactor.core.publisher.Flux;

import app.boardcraft.assistant.AssistantFailure;
import app.boardcraft.assistant.AssistantFailure.Code;
import app.boardcraft.assistant.AssistantKeys.Key;
import app.boardcraft.assistant.AssistantModels;
import app.boardcraft.assistant.Provider;

/**
 * Stands in for the AI providers in tests: a model that answers each round
 * with what the test scripted, and a provider that refuses the key "wrong".
 */
public class ScriptedModels implements AssistantModels {

    /** What the model answers in one round: words, tool calls, or both. */
    public record Round(String text, List<Call> calls, RuntimeException failure) {

        static Round say(String text) {
            return new Round(text, List.of(), null);
        }

        static Round call(String tool, String arguments) {
            return new Round("", List.of(new Call(tool, arguments)), null);
        }

        static Round fail(RuntimeException failure) {
            return new Round("", List.of(), failure);
        }
    }

    public record Call(String tool, String arguments) {
    }

    private final Deque<Function<Prompt, Round>> script = new ArrayDeque<>();

    /** What the model was sent, round by round. */
    final List<Prompt> prompts = new ArrayList<>();

    /** The tools the model was offered in the last request. */
    volatile List<String> offered = List.of();

    volatile Key lastKey;

    synchronized void reset() {
        this.script.clear();
        this.prompts.clear();
        this.offered = List.of();
        this.lastKey = null;
    }

    synchronized void then(Round round) {
        this.script.add((prompt) -> round);
    }

    synchronized void then(Function<Prompt, Round> round) {
        this.script.add(round);
    }

    /** The answer of the last tool call in a prompt. */
    static String lastResult(Prompt prompt) {
        List<Message> messages = prompt.getInstructions();
        if (messages.getLast() instanceof ToolResponseMessage tools) {
            return tools.getResponses().getLast().responseData();
        }
        throw new AssertionError("The prompt does not end with a tool result.");
    }

    @Override
    public List<String> models(Key key) {
        if (key.secret().equals("wrong")) {
            throw new AssistantFailure(Code.KEY_REFUSED, null);
        }
        return List.of("claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5");
    }

    @Override
    public String suggested(Provider provider, List<String> models) {
        return provider == Provider.ANTHROPIC ? "claude-opus-5-5" : null;
    }

    @Override
    public Session open(Key key, List<ToolCallback> tools) {
        this.lastKey = key;
        this.offered = tools.stream().map((tool) -> tool.getToolDefinition().name()).toList();
        return new Session(new Model(), ToolCallingChatOptions.builder().toolCallbacks(tools).build());
    }

    @Override
    public AssistantFailure failure(Throwable ex) {
        return ex instanceof AssistantFailure failure ? failure : new AssistantFailure(Code.FAILED, ex);
    }

    private synchronized Round next(Prompt prompt) {
        this.prompts.add(prompt);
        Function<Prompt, Round> round = this.script.poll();
        return round != null ? round.apply(prompt) : Round.say("Done.");
    }

    private final class Model implements ChatModel {

        @Override
        public ChatResponse call(Prompt prompt) {
            Round round = next(prompt);
            if (round.failure() != null) {
                throw round.failure();
            }
            List<AssistantMessage.ToolCall> calls = new ArrayList<>();
            for (Call call : round.calls()) {
                calls.add(new AssistantMessage.ToolCall("call_" + ScriptedModels.this.prompts.size() + "_" + calls.size(),
                        "function", call.tool(), call.arguments()));
            }
            AssistantMessage message = AssistantMessage.builder().content(round.text()).toolCalls(calls).build();
            return new ChatResponse(List.of(new Generation(message)),
                    ChatResponseMetadata.builder().usage(new DefaultUsage(100, 20)).build());
        }

        @Override
        public Flux<ChatResponse> stream(Prompt prompt) {
            return Flux.defer(() -> Flux.just(call(prompt)));
        }
    }
}
