package app.boardcraft.assistant;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import com.anthropic.client.AnthropicClient;
import com.anthropic.errors.AnthropicServiceException;
import com.anthropic.models.messages.OutputConfig;
import com.google.genai.Client;
import com.google.genai.types.HttpOptions;
import com.openai.errors.OpenAIServiceException;
import org.springframework.ai.anthropic.AnthropicCacheOptions;
import org.springframework.ai.anthropic.AnthropicCacheStrategy;
import org.springframework.ai.anthropic.AnthropicChatModel;
import org.springframework.ai.anthropic.AnthropicChatOptions;
import org.springframework.ai.anthropic.AnthropicSetup;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.google.genai.GoogleGenAiChatModel;
import org.springframework.ai.google.genai.GoogleGenAiChatOptions;
import org.springframework.ai.google.genai.common.GoogleGenAiThinkingLevel;
import org.springframework.ai.openai.OpenAiChatModel;
import org.springframework.ai.openai.OpenAiChatOptions;
import org.springframework.ai.tool.ToolCallback;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import app.boardcraft.assistant.AssistantFailure.Code;
import app.boardcraft.assistant.AssistantKeys.Key;

/**
 * The providers through Spring AI: Anthropic with its own library, Gemini
 * with Google's, and everything that speaks the OpenAI API with OpenAI's.
 * The models are built here from a stored key, not by Spring AI's
 * auto-configuration, which expects one key in the configuration.
 */
@Component
class SpringAiModels implements AssistantModels {

    static final String SUGGESTED_CLAUDE = "claude-opus-5-5";

    /** The most a model may write in one round. */
    private static final int MAX_OUTPUT = 16_000;

    private static final Duration CALL_TIMEOUT = Duration.ofMinutes(5);

    private static final Duration LIST_TIMEOUT = Duration.ofSeconds(15);

    private static final Duration KEEP = Duration.ofMinutes(10);

    private static final String GEMINI = "https://generativelanguage.googleapis.com/v1beta";

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private static final Pattern VERSION = Pattern.compile("(\\d+(?:\\.\\d+)?)");

    private record Built(ChatModel model, Instant at) {
    }

    private final Map<String, Built> built = new ConcurrentHashMap<>();

    /** Redirects are not followed: an address is asked as given, and nowhere else. */
    private final HttpClient http = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(5))
        .followRedirects(HttpClient.Redirect.NEVER)
        .build();

    private final Clock clock;

    SpringAiModels(Clock clock) {
        this.clock = clock;
    }

    @Override
    public List<String> models(Key key) {
        try {
            return switch (key.provider()) {
                case ANTHROPIC -> claudeModels(key);
                case GEMINI -> geminiModels(key);
                default -> openAiModels(key);
            };
        }
        catch (AssistantFailure ex) {
            throw ex;
        }
        catch (RuntimeException | IOException ex) {
            throw failure(ex);
        }
        catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new AssistantFailure(Code.PROVIDER_BUSY, ex);
        }
    }

    private List<String> claudeModels(Key key) {
        AnthropicClient client = AnthropicSetup.setupSyncClient(null, key.secret(), LIST_TIMEOUT, 0, null, Map.of());
        try {
            List<String> ids = new ArrayList<>();
            client.models().list().autoPager().forEach((model) -> ids.add(model.id()));
            return ids;
        }
        finally {
            client.close();
        }
    }

    private List<String> geminiModels(Key key) throws IOException, InterruptedException {
        JsonNode body = get(GEMINI + "/models?pageSize=1000", "x-goog-api-key", key.secret());
        List<String> ids = new ArrayList<>();
        for (JsonNode model : body.path("models")) {
            boolean chats = false;
            for (JsonNode method : model.path("supportedGenerationMethods")) {
                chats |= method.asString("").equals("generateContent");
            }
            String name = model.path("name").asString("");
            if (chats && name.startsWith("models/gemini")) {
                ids.add(name.substring("models/".length()));
            }
        }
        ids.sort(Comparator.comparingDouble(SpringAiModels::version).reversed().thenComparing(Comparator.naturalOrder()));
        return ids;
    }

    private List<String> openAiModels(Key key) throws IOException, InterruptedException {
        JsonNode body = get(address(key) + "/models", "Authorization", "Bearer " + secret(key));
        List<String> ids = new ArrayList<>();
        body.path("data").forEach((model) -> ids.add(model.path("id").asString("")));
        ids.removeIf(String::isBlank);
        ids.sort(Comparator.naturalOrder());
        return ids;
    }

    private JsonNode get(String address, String header, String value) throws IOException, InterruptedException {
        HttpRequest request = HttpRequest.newBuilder(URI.create(address))
            .timeout(LIST_TIMEOUT)
            .header(header, value)
            .GET()
            .build();
        HttpResponse<String> response = this.http.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        if (response.statusCode() != 200) {
            // Gemini answers a wrong key with 400.
            boolean wrongKey = response.statusCode() == 400 && header.equals("x-goog-api-key");
            throw new AssistantFailure(wrongKey ? Code.KEY_REFUSED : code(response.statusCode(), ""), null);
        }
        return JSON.readTree(response.body());
    }

    @Override
    public String suggested(Provider provider, List<String> models) {
        return switch (provider) {
            case ANTHROPIC -> models.contains(SUGGESTED_CLAUDE) ? SUGGESTED_CLAUDE
                    : models.stream().filter((id) -> id.contains("opus")).findFirst().orElse(null);
            // The newest Flash model that is neither a small, a live nor a special one.
            case GEMINI -> models.stream()
                .filter((id) -> id.contains("flash") && !id.contains("lite") && !id.contains("live")
                        && !id.contains("image") && !id.contains("tts") && !id.contains("audio"))
                .max(Comparator.comparingDouble(SpringAiModels::version)
                    .thenComparing((id) -> !id.contains("preview")))
                .orElse(null);
            default -> null;
        };
    }

    private static double version(String id) {
        Matcher matcher = VERSION.matcher(id);
        return matcher.find() ? Double.parseDouble(matcher.group(1)) : 0;
    }

    @Override
    public Session open(Key key, List<ToolCallback> tools) {
        return switch (key.provider()) {
            case ANTHROPIC -> {
                AnthropicChatOptions options = claude(key).toolCallbacks(tools).build();
                yield new Session(model(key, () -> AnthropicChatModel.builder().options(claude(key).build()).build()),
                        options);
            }
            case GEMINI -> {
                GoogleGenAiChatOptions options = gemini(key).toolCallbacks(tools).build();
                yield new Session(model(key, () -> GoogleGenAiChatModel.builder()
                    .genAiClient(Client.builder()
                        .apiKey(key.secret())
                        // The library's default version refuses tool calls. Only tests give an address.
                        .httpOptions(key.address() != null
                                ? HttpOptions.builder().apiVersion("v1beta").baseUrl(key.address()).build()
                                : HttpOptions.builder().apiVersion("v1beta").build())
                        .build())
                    .options(gemini(key).build())
                    .build()), options);
            }
            default -> {
                OpenAiChatOptions options = openAi(key).toolCallbacks(tools).build();
                yield new Session(model(key, () -> OpenAiChatModel.builder().options(openAi(key).build()).build()),
                        options);
            }
        };
    }

    private static AnthropicChatOptions.Builder claude(Key key) {
        AnthropicChatOptions.Builder options = AnthropicChatOptions.builder()
            .apiKey(key.secret())
            .model(key.model())
            .maxTokens(MAX_OUTPUT)
            .timeout(CALL_TIMEOUT)
            .maxRetries(1)
            // Instructions and tools are the same for every request: the provider keeps them for some minutes.
            .cacheOptions(AnthropicCacheOptions.builder().strategy(AnthropicCacheStrategy.SYSTEM_AND_TOOLS).build());
        if (key.address() != null) {
            // Only tests give an address.
            options.baseUrl(key.address());
        }
        // Models before Claude 4.6 know neither adaptive thinking nor effort; they run as they are.
        if (!key.model().matches(".*-(3|4|4-[0-5])(-\\d{8})?$") && !key.model().contains("claude-3")) {
            options.thinkingAdaptive().effort(OutputConfig.Effort.LOW);
        }
        return options;
    }

    private static GoogleGenAiChatOptions.Builder gemini(Key key) {
        GoogleGenAiChatOptions.Builder options = GoogleGenAiChatOptions.builder()
            .model(key.model())
            .maxOutputTokens(MAX_OUTPUT)
            // Gemini returns a signature with each tool call and refuses the next round without it.
            .includeThoughts(true);
        if (version(key.model()) >= 3) {
            options.thinkingLevel(GoogleGenAiThinkingLevel.LOW);
        }
        return options;
    }

    private static OpenAiChatOptions.Builder openAi(Key key) {
        return OpenAiChatOptions.builder()
            .baseUrl(address(key))
            .apiKey(secret(key))
            .model(key.model())
            .timeout(CALL_TIMEOUT);
    }

    private static String address(Key key) {
        return key.provider() == Provider.CUSTOM ? key.address() : key.provider().address();
    }

    /** An own server often asks for no key, but the library wants one. */
    private static String secret(Key key) {
        return key.secret().isEmpty() ? "none" : key.secret();
    }

    /** One model per stored key, kept for some minutes: building one opens connections of its own. */
    private ChatModel model(Key key, java.util.function.Supplier<ChatModel> build) {
        Instant now = this.clock.instant();
        this.built.values().removeIf((entry) -> entry.at().plus(KEEP).isBefore(now));
        String id = key.scope() + "|" + key.provider() + "|" + key.address() + "|" + key.model() + "|"
                + fingerprint(key.secret());
        return this.built.compute(id, (k, entry) -> new Built(entry != null ? entry.model() : build.get(), now)).model();
    }

    private static String fingerprint(String secret) {
        try {
            return HexFormat.of()
                .formatHex(MessageDigest.getInstance("SHA-256").digest(secret.getBytes(StandardCharsets.UTF_8)), 0, 8);
        }
        catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }

    @Override
    public AssistantFailure failure(Throwable ex) {
        for (Throwable cause = ex; cause != null; cause = cause.getCause() != cause ? cause.getCause() : null) {
            if (cause instanceof AssistantFailure failure) {
                return failure;
            }
            if (cause instanceof AnthropicServiceException service) {
                return new AssistantFailure(code(service.statusCode(), message(service)), ex);
            }
            if (cause instanceof OpenAIServiceException service) {
                return new AssistantFailure(code(service.statusCode(), message(service)), ex);
            }
            if (cause instanceof com.google.genai.errors.ApiException api) {
                return new AssistantFailure(code(api.code(), message(api)), ex);
            }
            if (cause instanceof IOException || cause instanceof java.util.concurrent.TimeoutException) {
                return new AssistantFailure(Code.PROVIDER_BUSY, ex);
            }
        }
        return new AssistantFailure(Code.FAILED, ex);
    }

    private static String message(Throwable ex) {
        return ex.getMessage() != null ? ex.getMessage().toLowerCase(java.util.Locale.ROOT) : "";
    }

    private static Code code(int status, String message) {
        if (status == 401 || status == 403) {
            return Code.KEY_REFUSED;
        }
        // A model without sight refuses a request with pictures; the wording differs per provider.
        if ((status == 400 || status == 404 || status == 422) && message.contains("image")
                && (message.contains("support") || message.contains("vision") || message.contains("multimodal")
                        || message.contains("modalit"))) {
            return Code.NO_IMAGES;
        }
        if (status == 404) {
            return Code.MODEL_REFUSED;
        }
        if (status == 413 || (status == 400 && (message.contains("too long") || message.contains("context")
                || message.contains("too many tokens") || message.contains("token count")))) {
            return Code.TOO_LONG;
        }
        // Gemini answers a wrong key with 400.
        if (status == 400 && message.contains("api key")) {
            return Code.KEY_REFUSED;
        }
        if (status == 408 || status == 429 || status >= 500) {
            return Code.PROVIDER_BUSY;
        }
        return Code.FAILED;
    }
}
