package app.boardcraft.web;

import java.io.IOException;

import com.fasterxml.jackson.annotation.JsonInclude;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;

/** The body of every error answer of the API. */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ApiError(String code, String message, Long retryAfterSeconds) {

    public ApiError(String code, String message) {
        this(code, message, null);
    }

    /** Writes an error from a servlet filter, where no message converter is at hand. */
    public static void write(HttpServletResponse response, HttpStatus status, String code, String message)
            throws IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write("{\"code\":\"" + code + "\",\"message\":\"" + message.replace("\"", "\\\"") + "\"}");
    }
}
