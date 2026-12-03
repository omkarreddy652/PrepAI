package interview_platform.controller;

import interview_platform.dto.LoginRequest;
import interview_platform.entity.User;
import interview_platform.service.JwtService;
import interview_platform.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserService userService;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;

    public AuthController(
            UserService userService,
            JwtService jwtService,
            PasswordEncoder passwordEncoder) {

        this.userService = userService;
        this.jwtService = jwtService;
        this.passwordEncoder = passwordEncoder;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(
            @Valid @RequestBody LoginRequest request) {

        User user = userService
                .getUserByEmail(request.getEmail())
                .orElse(null);

        if (user == null) {
            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body("Invalid email or password");
        }

        boolean passwordCorrect = passwordEncoder.matches(
                request.getPassword(),
                user.getPassword()
        );

        if (!passwordCorrect) {
            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body("Invalid email or password");
        }

        String token = jwtService.generateToken(user.getEmail());

        return ResponseEntity.ok(
                new LoginResponse(
                        "Login successful",
                        token,
                        user.getUserId(),
                        user.getName(),
                        user.getEmail(),
                        user.getRole()
                )
        );
    }

    public static class LoginResponse {

        private String message;
        private String token;
        private Integer userId;
        private String name;
        private String email;
        private String role;

        public LoginResponse(
                String message,
                String token,
                Integer userId,
                String name,
                String email,
                String role) {

            this.message = message;
            this.token = token;
            this.userId = userId;
            this.name = name;
            this.email = email;
            this.role = role;
        }

        public String getMessage() {
            return message;
        }

        public String getToken() {
            return token;
        }

        public Integer getUserId() {
            return userId;
        }

        public String getName() {
            return name;
        }

        public String getEmail() {
            return email;
        }

        public String getRole() {
            return role;
        }
    }

    @PutMapping("/change-password")
    public ResponseEntity<?> changePassword(
            org.springframework.security.core.Authentication authentication,
            @Valid @RequestBody interview_platform.dto.ChangePasswordRequest request) {

        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication.getName() == null
                || authentication.getName().isBlank()) {
            throw new org.springframework.security.authentication.InsufficientAuthenticationException(
                    "Authentication required");
        }

        userService.changePassword(
                authentication.getName(),
                request.getCurrentPassword(),
                request.getNewPassword()
        );

        return ResponseEntity.ok(
                java.util.Map.of("message", "Password updated successfully")
        );
    }
}