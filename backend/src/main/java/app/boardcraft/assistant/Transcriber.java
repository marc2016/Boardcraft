package app.boardcraft.assistant;

import app.boardcraft.assistant.AssistantKeys.Key;

/**
 * Turns a spoken request into text (#329). Behind an interface like
 * {@link AssistantModels}, so that tests put a provider of their own in its place.
 */
public interface Transcriber {

    /**
     * What is said in a recording, in the language it is said in; empty when nothing is said.
     * @param key the provider's key; its model is the one that transcribes
     * @param wav the recording, as {@link Speech} checked it
     * @param language the language the person probably speaks, as a two-letter code, or null
     * @throws AssistantFailure when the provider refuses the key or the model, or cannot be reached
     */
    String transcribe(Key key, byte[] wav, String language);
}
