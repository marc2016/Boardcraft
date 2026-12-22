package app.boardcraft.publicapi;

import java.net.URI;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import app.boardcraft.mcp.BoardTools.ToolError;
import app.boardcraft.web.ApiException;

/**
 * Errors of the public API as problem details (RFC 9457), each with a stable
 * {@code code} that scripts can rely on.
 */
@RestControllerAdvice(assignableTypes = PublicApiController.class)
@Order(Ordered.HIGHEST_PRECEDENCE)
class PublicApiErrors {

    private static final Logger log = LoggerFactory.getLogger(PublicApiErrors.class);

    static final MediaType PROBLEM = MediaType.APPLICATION_PROBLEM_JSON;

    @ExceptionHandler(ToolError.class)
    ResponseEntity<ProblemDetail> tool(ToolError ex) {
        return switch (ex.kind()) {
            case NOT_FOUND -> problem(HttpStatus.NOT_FOUND, "not_found", ex.getMessage());
            case FORBIDDEN -> problem(HttpStatus.FORBIDDEN, "forbidden", ex.getMessage());
            case LOCKED -> problem(HttpStatus.CONFLICT, "locked", ex.getMessage());
            case RATE_LIMITED -> {
                ResponseEntity<ProblemDetail> answer = problem(HttpStatus.TOO_MANY_REQUESTS, "rate_limited",
                        ex.getMessage());
                yield ResponseEntity.status(answer.getStatusCode())
                    .header(HttpHeaders.RETRY_AFTER, "60")
                    .contentType(PROBLEM)
                    .body(answer.getBody());
            }
            case INVALID -> problem(HttpStatus.BAD_REQUEST, "invalid", ex.getMessage());
        };
    }

    @ExceptionHandler(ApiException.class)
    ResponseEntity<ProblemDetail> api(ApiException ex) {
        HttpStatus status = HttpStatus.valueOf(ex.status().value());
        String code = switch (status) {
            case NOT_FOUND -> "not_found";
            case FORBIDDEN -> "forbidden";
            case TOO_MANY_REQUESTS -> "rate_limited";
            default -> "invalid";
        };
        return problem(status, code, ex.getMessage());
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<ProblemDetail> unreadable(HttpMessageNotReadableException ex) {
        return problem(HttpStatus.BAD_REQUEST, "invalid", "The request body is missing or is not valid JSON.");
    }

    @ExceptionHandler(MissingServletRequestParameterException.class)
    ResponseEntity<ProblemDetail> missing(MissingServletRequestParameterException ex) {
        return problem(HttpStatus.BAD_REQUEST, "invalid", "The parameter %s is missing.".formatted(ex.getParameterName()));
    }

    /** An id in an address that is not an id names nothing. */
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    ResponseEntity<ProblemDetail> mismatch(MethodArgumentTypeMismatchException ex) {
        return problem(HttpStatus.NOT_FOUND, "not_found", "Not found.");
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    ResponseEntity<ProblemDetail> method(HttpRequestMethodNotSupportedException ex) {
        return problem(HttpStatus.METHOD_NOT_ALLOWED, "invalid", "This method is not allowed here.");
    }

    @ExceptionHandler(RuntimeException.class)
    ResponseEntity<ProblemDetail> unexpected(RuntimeException ex) {
        log.warn("Public API call failed", ex);
        return problem(HttpStatus.INTERNAL_SERVER_ERROR, "server_error", "Something went wrong on the server.");
    }

    private static ResponseEntity<ProblemDetail> problem(HttpStatus status, String code, String detail) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
        problem.setType(URI.create("about:blank"));
        problem.setProperty("code", code);
        return ResponseEntity.status(status).contentType(PROBLEM).body(problem);
    }
}
