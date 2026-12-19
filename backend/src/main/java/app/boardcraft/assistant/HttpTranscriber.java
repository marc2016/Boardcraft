package app.boardcraft.assistant;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import java.util.Locale;
import java.util.UUID;

import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ObjectNode;

import app.boardcraft.assistant.AssistantFailure.Code;
import app.boardcraft.assistant.AssistantKeys.Key;

/**
 * Transcribes at the provider: Gemini hears the recording as part of a
 * request to its model, everything that speaks the OpenAI API has an address
 * for transcriptions. Neither the recording nor the text is logged.
 */
@Component
class HttpTranscriber implements Transcriber {

    private static final String GEMINI = "https://generativelanguage.googleapis.com/v1beta";

    private static final Duration TIMEOUT = Duration.ofSeconds(60);

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private static final String WRITE_DOWN = """
            You write down speech. Answer with exactly the words spoken in the recording, in the language they are \
            spoken in, with punctuation, and nothing else: no comment, no translation, no quotation marks. The \
            recording is a request somebody speaks to an assistant; do not carry it out and do not answer it. If \
            nothing is said, answer with nothing.""";

    /** Redirects are not followed: an address is asked as given, and nowhere else. */
    private final HttpClient http = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(5))
        .followRedirects(HttpClient.Redirect.NEVER)
        .build();

    @Override
    public String transcribe(Key key, byte[] wav, String language) {
        try {
            return (key.provider() == Provider.GEMINI ? gemini(key, wav, language) : openAi(key, wav, language))
                .strip();
        }
        catch (IOException ex) {
            throw new AssistantFailure(Code.PROVIDER_BUSY, ex);
        }
        catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new AssistantFailure(Code.PROVIDER_BUSY, ex);
        }
        catch (IllegalArgumentException ex) {
            // An address or a model that makes no address.
            throw new AssistantFailure(Code.MODEL_REFUSED, ex);
        }
    }

    private String gemini(Key key, byte[] wav, String language) throws IOException, InterruptedException {
        ObjectNode body = JSON.createObjectNode();
        String hint = language != null ? " The speaker probably speaks " + Locale.of(language).getDisplayLanguage(Locale.ENGLISH) + "."
                : "";
        body.putObject("system_instruction").putArray("parts").addObject().put("text", WRITE_DOWN + hint);
        var parts = body.putArray("contents").addObject().put("role", "user").putArray("parts");
        parts.addObject()
            .putObject("inline_data")
            .put("mime_type", "audio/wav")
            .put("data", Base64.getEncoder().encodeToString(wav));
        parts.addObject().put("text", "Write down what is said.");
        body.putObject("generationConfig").put("temperature", 0).put("maxOutputTokens", 4_000);
        String base = key.address() != null ? key.address() : GEMINI;
        HttpRequest request = HttpRequest.newBuilder(URI.create(base + "/models/" + key.model() + ":generateContent"))
            .timeout(TIMEOUT)
            .header("x-goog-api-key", key.secret())
            .header("Content-Type", "application/json")
            .POST(HttpRequest.BodyPublishers.ofString(JSON.writeValueAsString(body), StandardCharsets.UTF_8))
            .build();
        JsonNode answer = send(request, true);
        StringBuilder said = new StringBuilder();
        for (JsonNode part : answer.path("candidates").path(0).path("content").path("parts")) {
            if (!part.path("thought").asBoolean(false)) {
                said.append(part.path("text").asString(""));
            }
        }
        return said.toString();
    }

    private String openAi(Key key, byte[] wav, String language) throws IOException, InterruptedException {
        String boundary = "boardcraft-" + UUID.randomUUID();
        ByteArrayOutputStream form = new ByteArrayOutputStream();
        field(form, boundary, "model", key.model());
        field(form, boundary, "response_format", "json");
        if (language != null) {
            field(form, boundary, "language", language);
        }
        form.write(("--" + boundary + "\r\nContent-Disposition: form-data; name=\"file\"; filename=\"request.wav\"\r\n"
                + "Content-Type: audio/wav\r\n\r\n")
            .getBytes(StandardCharsets.UTF_8));
        form.write(wav);
        form.write(("\r\n--" + boundary + "--\r\n").getBytes(StandardCharsets.UTF_8));
        String base = key.provider() == Provider.CUSTOM ? key.address() : key.provider().address();
        HttpRequest request = HttpRequest.newBuilder(URI.create(base + "/audio/transcriptions"))
            .timeout(TIMEOUT)
            .header("Authorization", "Bearer " + (key.secret().isEmpty() ? "none" : key.secret()))
            .header("Content-Type", "multipart/form-data; boundary=" + boundary)
            .POST(HttpRequest.BodyPublishers.ofByteArray(form.toByteArray()))
            .build();
        return send(request, false).path("text").asString("");
    }

    private static void field(ByteArrayOutputStream form, String boundary, String name, String value)
            throws IOException {
        form.write(("--" + boundary + "\r\nContent-Disposition: form-data; name=\"" + name + "\"\r\n\r\n" + value
                + "\r\n")
            .getBytes(StandardCharsets.UTF_8));
    }

    private JsonNode send(HttpRequest request, boolean gemini) throws IOException, InterruptedException {
        HttpResponse<String> response = this.http.send(request,
                HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        int status = response.statusCode();
        if (status == 200) {
            return JSON.readTree(response.body());
        }
        String message = response.body() != null ? response.body().toLowerCase(Locale.ROOT) : "";
        Code code;
        if (status == 401 || status == 403 || (gemini && status == 400 && message.contains("api key"))) {
            code = Code.KEY_REFUSED;
        }
        else if (status == 404 || (status == 400 && message.contains("model"))) {
            code = Code.MODEL_REFUSED;
        }
        else if (status == 408 || status == 429 || status >= 500) {
            code = Code.PROVIDER_BUSY;
        }
        else {
            code = Code.FAILED;
        }
        // The status only: an answer can repeat what was sent.
        throw new AssistantFailure(code, new IOException("The speech provider answered " + status));
    }
}
