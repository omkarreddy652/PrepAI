package interview_platform.controller;

import interview_platform.dto.RegisterRequest;
import interview_platform.entity.User;
import interview_platform.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/count")
    public long getUserCount() {
        return userService.getUserCount();
    }

    @PostMapping("/register")
    public ResponseEntity<String> registerUser(
            @Valid @RequestBody RegisterRequest request) {

        try {
            User user = userService.registerUser(request);

            return ResponseEntity
                    .status(HttpStatus.CREATED)
                    .body("User registered successfully with ID: "
                            + user.getUserId());

        } catch (RuntimeException e) {
            return ResponseEntity
                    .status(HttpStatus.CONFLICT)
                    .body(e.getMessage());
        }
    }

    // Get currently logged-in user
    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser(Authentication authentication) {

        String email = requireAuthenticatedEmail(authentication);

        User user = userService
                .getUserByEmail(email)
                .orElse(null);

        if (user == null) {
            return ResponseEntity
                    .status(HttpStatus.NOT_FOUND)
                    .body("User not found");
        }

        return ResponseEntity.ok(
                new UserResponse(
                        user.getUserId(),
                        user.getName(),
                        user.getEmail(),
                        user.getRole()
                )
        );
    }

    @PutMapping("/me")
    public ResponseEntity<UserResponse> updateCurrentUser(
            Authentication authentication,
            @Valid @RequestBody interview_platform.dto.UpdateUserProfileRequest request) {

        String email = requireAuthenticatedEmail(authentication);
        User updatedUser = userService.updateUserName(email, request.getName());

        return ResponseEntity.ok(
                new UserResponse(
                        updatedUser.getUserId(),
                        updatedUser.getName(),
                        updatedUser.getEmail(),
                        updatedUser.getRole()
                )
        );
    }

    private String requireAuthenticatedEmail(Authentication authentication) {
        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication.getName() == null
                || authentication.getName().isBlank()) {
            throw new org.springframework.security.authentication.InsufficientAuthenticationException(
                    "Authentication required");
        }
        return authentication.getName();
    }

    // Response object - does not expose password
    public static class UserResponse {

        private Integer userId;
        private String name;
        private String email;
        private String role;

        public UserResponse(
                Integer userId,
                String name,
                String email,
                String role) {

            this.userId = userId;
            this.name = name;
            this.email = email;
            this.role = role;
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
}