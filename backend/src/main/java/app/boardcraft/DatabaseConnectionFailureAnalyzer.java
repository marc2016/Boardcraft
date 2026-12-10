package app.boardcraft;

import java.sql.SQLException;

import org.springframework.boot.diagnostics.AbstractFailureAnalyzer;
import org.springframework.boot.diagnostics.FailureAnalysis;

/**
 * Turns a failed database connection at startup into a short, actionable message
 * instead of a long stack trace.
 */
class DatabaseConnectionFailureAnalyzer extends AbstractFailureAnalyzer<SQLException> {

    @Override
    protected FailureAnalysis analyze(Throwable rootFailure, SQLException cause) {
        if (!isConnectionProblem(cause.getSQLState())) {
            return null;
        }
        return new FailureAnalysis("Boardcraft could not connect to its database: " + cause.getMessage(),
                "Check that PostgreSQL is running and reachable, and that SPRING_DATASOURCE_URL, "
                        + "SPRING_DATASOURCE_USERNAME and SPRING_DATASOURCE_PASSWORD are set correctly.",
                cause);
    }

    /** SQLSTATE classes: 08 connection exception, 28 invalid authorization, 3D invalid database name. */
    private static boolean isConnectionProblem(String sqlState) {
        return sqlState != null && (sqlState.startsWith("08") || sqlState.startsWith("28") || sqlState.startsWith("3D"));
    }
}
