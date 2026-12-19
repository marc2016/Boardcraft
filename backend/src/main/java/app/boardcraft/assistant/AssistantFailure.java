package app.boardcraft.assistant;

/** Why the assistant cannot answer. The code goes to the panel, which has a text for each; the cause only to the log. */
public class AssistantFailure extends RuntimeException {

    public enum Code {

        /** The provider refuses the key. */
        KEY_REFUSED("key_refused"),
        /** The provider does not know the model, or the key may not use it. */
        MODEL_REFUSED("model_refused"),
        /** Rate limit, overload or a fault at the provider, or it cannot be reached. */
        PROVIDER_BUSY("provider_busy"),
        /** The request does not fit the model. */
        TOO_LONG("too_long"),
        /** The model does not read pictures. */
        NO_IMAGES("no_images"),
        /** The model declined to answer. */
        DECLINED("declined"),
        /** Too many rounds or too much time. */
        TIMEOUT("timeout"),
        /** Anything else. */
        FAILED("failed");

        private final String key;

        Code(String key) {
            this.key = key;
        }

        public String key() {
            return this.key;
        }
    }

    private final Code code;

    public AssistantFailure(Code code, Throwable cause) {
        super(code.key(), cause);
        this.code = code;
    }

    public Code code() {
        return this.code;
    }
}
