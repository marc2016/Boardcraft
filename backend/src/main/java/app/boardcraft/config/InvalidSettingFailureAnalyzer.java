package app.boardcraft.config;

import org.springframework.boot.diagnostics.AbstractFailureAnalyzer;
import org.springframework.boot.diagnostics.FailureAnalysis;

/** Reports an unusable setting as a short message that names it, instead of a stack trace. */
class InvalidSettingFailureAnalyzer extends AbstractFailureAnalyzer<InvalidSettingException> {

    @Override
    protected FailureAnalysis analyze(Throwable rootFailure, InvalidSettingException cause) {
        return new FailureAnalysis("Boardcraft cannot start with its current settings: " + cause.getMessage(),
                "Correct the environment variable " + cause.setting() + " and start again.", cause);
    }
}
