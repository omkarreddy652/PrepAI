package interview_platform.service;

import interview_platform.entity.User;
import interview_platform.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserSettingsServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    private UserService userService;

    @BeforeEach
    void setUp() {
        userService = new UserService(userRepository, passwordEncoder);
    }

    @Test
    void updateUserNameTrimsAndUpdatesOnlyName() {
        User existing = new User();
        existing.setUserId(42);
        existing.setName("Original Name");
        existing.setEmail("user@test.local");
        existing.setPassword("$2a$10$existinghash");
        existing.setRole("student");

        when(userRepository.findByEmail("user@test.local")).thenReturn(Optional.of(existing));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        User updated = userService.updateUserName("user@test.local", "  Updated Name  ");

        assertEquals("Updated Name", updated.getName());
        assertEquals("user@test.local", updated.getEmail());
        assertEquals("$2a$10$existinghash", updated.getPassword());
        assertEquals("student", updated.getRole());
        verify(userRepository).save(existing);
    }

    @Test
    void updateUserNameRejectsBlankAndOverlongNames() {
        assertThrows(IllegalArgumentException.class,
                () -> userService.updateUserName("user@test.local", "   "));
        assertThrows(IllegalArgumentException.class,
                () -> userService.updateUserName("user@test.local", "a".repeat(101)));

        verifyNoInteractions(userRepository);
    }

    @Test
    void changePasswordVerifiesCurrentAndEncodesNewPassword() {
        User existing = new User();
        existing.setUserId(42);
        existing.setEmail("user@test.local");
        existing.setPassword("$2a$10$oldhash");

        when(userRepository.findByEmail("user@test.local")).thenReturn(Optional.of(existing));
        when(passwordEncoder.matches("oldSecret1", "$2a$10$oldhash")).thenReturn(true);
        when(passwordEncoder.matches("newSecret2", "$2a$10$oldhash")).thenReturn(false);
        when(passwordEncoder.encode("newSecret2")).thenReturn("$2a$10$newhash");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        userService.changePassword("user@test.local", "oldSecret1", "newSecret2");

        assertEquals("$2a$10$newhash", existing.getPassword());
        verify(passwordEncoder).encode("newSecret2");
        verify(userRepository).save(existing);
    }

    @Test
    void changePasswordRejectsIncorrectCurrentPassword() {
        User existing = new User();
        existing.setEmail("user@test.local");
        existing.setPassword("$2a$10$oldhash");

        when(userRepository.findByEmail("user@test.local")).thenReturn(Optional.of(existing));
        when(passwordEncoder.matches("wrongPass", "$2a$10$oldhash")).thenReturn(false);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> userService.changePassword("user@test.local", "wrongPass", "newSecret2"));

        assertEquals("Current password is incorrect", ex.getMessage());
        verify(userRepository, never()).save(any());
        verify(passwordEncoder, never()).encode(any());
    }

    @Test
    void changePasswordRejectsInvalidAndDuplicateNewPasswords() {
        assertThrows(IllegalArgumentException.class,
                () -> userService.changePassword("user@test.local", "   ", "newSecret2"));
        assertThrows(IllegalArgumentException.class,
                () -> userService.changePassword("user@test.local", "oldSecret1", "   "));
        assertThrows(IllegalArgumentException.class,
                () -> userService.changePassword("user@test.local", "oldSecret1", "12345"));
        assertThrows(IllegalArgumentException.class,
                () -> userService.changePassword("user@test.local", "oldSecret1", "x".repeat(129)));

        User existing = new User();
        existing.setEmail("user@test.local");
        existing.setPassword("$2a$10$oldhash");
        when(userRepository.findByEmail("user@test.local")).thenReturn(Optional.of(existing));
        when(passwordEncoder.matches("oldSecret1", "$2a$10$oldhash")).thenReturn(true);

        IllegalArgumentException sameEx = assertThrows(IllegalArgumentException.class,
                () -> userService.changePassword("user@test.local", "oldSecret1", "oldSecret1"));
        assertEquals("New password must be different from your current password", sameEx.getMessage());
        verify(userRepository, never()).save(any());
    }
}
