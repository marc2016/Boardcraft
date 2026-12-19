package app.boardcraft;

import java.util.ArrayList;
import java.util.List;

import app.boardcraft.assistant.AssistantFailure;
import app.boardcraft.assistant.AssistantFailure.Code;
import app.boardcraft.assistant.AssistantKeys.Key;
import app.boardcraft.assistant.Transcriber;

/** Stands in for the speech providers in tests: hears what the test says, and refuses the key "wrong". */
public class ScriptedTranscriber implements Transcriber {

    /** One recording as it was passed on. */
    public record Heard(Key key, int bytes, String language) {
    }

    final List<Heard> heard = new ArrayList<>();

    volatile String says = "";

    @Override
    public String transcribe(Key key, byte[] wav, String language) {
        if (key.secret().startsWith("wrong")) {
            throw new AssistantFailure(Code.KEY_REFUSED, null);
        }
        this.heard.add(new Heard(key, wav.length, language));
        return this.says;
    }
}
