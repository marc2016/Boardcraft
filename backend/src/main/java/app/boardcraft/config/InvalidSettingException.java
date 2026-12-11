package app.boardcraft.config;

/** A setting of the instance is missing or cannot be used. Stops the start. */
public class InvalidSettingException extends RuntimeException {

    private final String setting;

    public InvalidSettingException(String setting, String problem) {
        super(setting + " " + problem);
        this.setting = setting;
    }

    public String setting() {
        return this.setting;
    }
}
