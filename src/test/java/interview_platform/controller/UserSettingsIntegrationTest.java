package interview_platform.controller;

import interview_platform.entity.User;
import interview_platform.repository.UserRepository;
import interview_platform.service.JwtService;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
class UserSettingsIntegrationTest {

    @Autowired
    private WebApplicationContext webApplicationContext;

    @Autowired
    @Qualifier("springSecurityFilterChain")
    private Filter springSecurityFilterChain;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    private MockMvc mockMvc;

    private User userA;
    private User userB;
    private String tokenA;
    private final String initialPassword = "InitialPass123";
    private final List<Integer> createdUserIds = new ArrayList<>();

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext)
                .addFilters(springSecurityFilterChain)
                .build();

        String suffix = UUID.randomUUID().toString().substring(0, 8);
        userA = createTempStudent("Settings User A", "settings_a_" + suffix + "@test.local", initialPassword);
        userB = createTempStudent("Settings User B", "settings_b_" + suffix + "@test.local", "OtherPass123");
        tokenA = jwtService.generateToken(userA.getEmail());
    }

    @AfterEach
    void tearDown() {
        createdUserIds.forEach(userRepository::deleteById);
    }

    @Test
    void updateProfileRequiresAuthentication() throws Exception {
        mockMvc.perform(put("/api/users/me")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("name", "No Auth"))))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/users/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void updateProfileUpdatesNameAndReflectsInGetMeWithoutModifyingEmailOrOtherUser() throws Exception {
        MvcResult updateResult = mockMvc.perform(put("/api/users/me")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "userId", userB.getUserId(),
                                "email", "spoofed@test.local",
                                "name", "  Updated QA Name  "
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userId").value(userA.getUserId()))
                .andExpect(jsonPath("$.name").value("Updated QA Name"))
                .andExpect(jsonPath("$.email").value(userA.getEmail()))
                .andExpect(jsonPath("$.role").value("student"))
                .andReturn();

        String updateBody = updateResult.getResponse().getContentAsString();
        assertFalse(updateBody.contains("password"));
        assertFalse(updateBody.contains("$2"));

        mockMvc.perform(get("/api/users/me")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userId").value(userA.getUserId()))
                .andExpect(jsonPath("$.name").value("Updated QA Name"))
                .andExpect(jsonPath("$.email").value(userA.getEmail()));

        User reloadedB = userRepository.findById(userB.getUserId()).orElseThrow();
        assertEquals("Settings User B", reloadedB.getName());
        assertEquals(userB.getEmail(), reloadedB.getEmail());
    }

    @Test
    void updateProfileRejectsBlankAndOverlongNames() throws Exception {
        mockMvc.perform(put("/api/users/me")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("name", "   "))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(put("/api/users/me")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("name", "a".repeat(101)))))
                .andExpect(status().isBadRequest());

        User reloadedA = userRepository.findById(userA.getUserId()).orElseThrow();
        assertEquals("Settings User A", reloadedA.getName());
    }

    @Test
    void changePasswordRequiresAuthentication() throws Exception {
        mockMvc.perform(put("/api/auth/change-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "currentPassword", initialPassword,
                                "newPassword", "NewSecret456"
                        ))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void changePasswordRejectsIncorrectCurrentBlankShortAndIdenticalPasswords() throws Exception {
        String originalHash = userRepository.findById(userA.getUserId()).orElseThrow().getPassword();

        mockMvc.perform(put("/api/auth/change-password")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "currentPassword", "WrongPass999",
                                "newPassword", "NewSecret456"
                        ))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("Current password is incorrect")));

        mockMvc.perform(put("/api/auth/change-password")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "currentPassword", "",
                                "newPassword", "NewSecret456"
                        ))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(put("/api/auth/change-password")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "currentPassword", initialPassword,
                                "newPassword", "12345"
                        ))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(put("/api/auth/change-password")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "currentPassword", initialPassword,
                                "newPassword", initialPassword
                        ))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("different")));

        String unchangedHash = userRepository.findById(userA.getUserId()).orElseThrow().getPassword();
        assertEquals(originalHash, unchangedHash);
    }

    @Test
    void changePasswordUpdatesBcryptHashAndEnforcesNewPasswordOnLoginWhileKeepingCurrentJwt() throws Exception {
        String newPassword = "UpdatedSecret456";

        MvcResult changeResult = mockMvc.perform(put("/api/auth/change-password")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "currentPassword", initialPassword,
                                "newPassword", newPassword
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Password updated successfully"))
                .andReturn();

        String changeBody = changeResult.getResponse().getContentAsString();
        assertFalse(changeBody.contains(initialPassword));
        assertFalse(changeBody.contains(newPassword));
        assertFalse(changeBody.contains("$2"));

        User updatedUser = userRepository.findById(userA.getUserId()).orElseThrow();
        assertNotEquals(newPassword, updatedUser.getPassword());
        assertTrue(updatedUser.getPassword().startsWith("$2"));
        assertTrue(passwordEncoder.matches(newPassword, updatedUser.getPassword()));
        assertFalse(passwordEncoder.matches(initialPassword, updatedUser.getPassword()));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", userA.getEmail(),
                                "password", initialPassword
                        ))))
                .andExpect(status().isUnauthorized());

        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", userA.getEmail(),
                                "password", newPassword
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(userA.getEmail()))
                .andReturn();

        JsonNode loginJson = objectMapper.readTree(loginResult.getResponse().getContentAsString());
        assertTrue(loginJson.hasNonNull("token"));
        assertFalse(loginJson.get("token").asText().isBlank());

        // Current JWT remains valid for the active session as specified
        mockMvc.perform(get("/api/users/me")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(userA.getEmail()));
    }

    private User createTempStudent(String name, String email, String rawPassword) {
        User user = new User();
        user.setName(name);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(rawPassword));
        user.setRole("student");
        User saved = userRepository.save(user);
        createdUserIds.add(saved.getUserId());
        return saved;
    }
}
