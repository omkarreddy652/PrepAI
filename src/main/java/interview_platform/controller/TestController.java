package interview_platform.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class TestController {

    @GetMapping("/api/test")
    public String test() {
        return "Interview Platform Backend is working!";
    }

    @GetMapping("/api/test/protected")
    public String protectedTest() {
        return "JWT authentication is working! This is a protected API.";
    }
}