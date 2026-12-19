package app.boardcraft.assistant;

import java.util.Arrays;
import java.util.Optional;

/** The AI providers a key can belong to. */
public enum Provider {

    ANTHROPIC("anthropic", "Anthropic", null),

    GEMINI("gemini", "Google Gemini", null),

    OPENAI("openai", "OpenAI", "https://api.openai.com/v1"),

    MISTRAL("mistral", "Mistral", "https://api.mistral.ai/v1"),

    OPENROUTER("openrouter", "OpenRouter", "https://openrouter.ai/api/v1"),

    /** A server that speaks the OpenAI API at an address the administrator gives, such as Ollama. */
    CUSTOM("custom", null, null);

    private final String key;

    private final String label;

    private final String address;

    Provider(String key, String label, String address) {
        this.key = key;
        this.label = label;
        this.address = address;
    }

    /** The name as stored and as used in the API. */
    public String key() {
        return this.key;
    }

    /** The provider's name as people know it; null for an own server, which is named by its address. */
    public String label() {
        return this.label;
    }

    /** The fixed address of a service that speaks the OpenAI API; null for the others. */
    public String address() {
        return this.address;
    }

    public boolean openAiCompatible() {
        return this == OPENAI || this == MISTRAL || this == OPENROUTER || this == CUSTOM;
    }

    public static Optional<Provider> of(String key) {
        return Arrays.stream(values()).filter((provider) -> provider.key.equals(key)).findFirst();
    }
}
