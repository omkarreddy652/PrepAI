package interview_platform.exception;

import org.springframework.http.HttpStatus;

public class Judge0Exception extends RuntimeException {

    private final HttpStatus status;

    public Judge0Exception(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public Judge0Exception(HttpStatus status, String message, Throwable cause) {
        super(message, cause);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
