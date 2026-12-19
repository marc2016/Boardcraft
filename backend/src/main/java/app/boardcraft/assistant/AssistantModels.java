package app.boardcraft.assistant;

import java.util.List;

import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.prompt.ChatOptions;
import org.springframework.ai.tool.ToolCallback;

import app.boardcraft.assistant.AssistantKeys.Key;

/**
 * The AI providers as the assistant needs them. Everything that knows a
 * provider's library is behind this interface, so that a change of library
 * touches one class, and tests can put a model of their own in its place.
 */
public interface AssistantModels {

    /** A model to talk to, with the options of one request. */
    record Session(ChatModel model, ChatOptions options) {
    }

    /**
     * The models the provider offers this key, which also proves the key.
     * @throws AssistantFailure when the provider refuses the key or cannot be reached
     */
    List<String> models(Key key);

    /** The model to suggest from a provider's list; null when the person has to pick. */
    String suggested(Provider provider, List<String> models);

    /** The key's model with these tools. The tools are offered to the model, not run by it. */
    Session open(Key key, List<ToolCallback> tools);

    /** What went wrong with a call, as the panel can say it. */
    AssistantFailure failure(Throwable ex);
}
