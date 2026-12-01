
package interview_platform.controller;

import interview_platform.dto.StudentProfileRequest;
import interview_platform.entity.StudentProfile;
import interview_platform.entity.User;
import interview_platform.service.StudentProfileService;
import interview_platform.service.UserService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/profile")
public class StudentProfileController {

    private final StudentProfileService profileService;
    private final UserService userService;

    public StudentProfileController(
            StudentProfileService profileService,
            UserService userService) {

        this.profileService = profileService;
        this.userService = userService;
    }

    // Get logged-in student's profile
    @GetMapping
    public ResponseEntity<?> getProfile(
            Authentication authentication) {

        User user = getAuthenticatedUser(authentication);

        if (user == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body("User not found");
        }

        StudentProfile profile = profileService
                .getProfileByUserId(user.getUserId())
                .orElse(null);

        if (profile == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body("Student profile not found");
        }

        return ResponseEntity.ok(toResponse(profile));
    }

    // Create logged-in student's profile
    @PostMapping
    public ResponseEntity<?> createProfile(
            Authentication authentication,
            @Valid @RequestBody StudentProfileRequest request) {

        User user = getAuthenticatedUser(authentication);

        if (user == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body("User not found");
        }

        if (profileService.getProfileByUserId(
                user.getUserId()).isPresent()) {

            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body("Student profile already exists");
        }

        StudentProfile profile = new StudentProfile();

        profile.setUser(user);
        applyRequest(profile, request);

        StudentProfile savedProfile = profileService.saveProfile(profile);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(toResponse(savedProfile));
    }

    // Update logged-in student's profile
    @PutMapping
    public ResponseEntity<?> updateProfile(
            Authentication authentication,
            @Valid @RequestBody StudentProfileRequest request) {

        User user = getAuthenticatedUser(authentication);

        if (user == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body("User not found");
        }

        try {
            StudentProfile updatedProfile = profileService.updateProfile(
                    user.getUserId(),
                    request.getPhone(),
                    request.getCollege(),
                    request.getDegree(),
                    request.getBranch(),
                    request.getGraduationYear(),
                    request.getSkills());

            return ResponseEntity.ok(toResponse(updatedProfile));

        } catch (IllegalArgumentException exception) {

            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(exception.getMessage());
        }
    }

    private User getAuthenticatedUser(
            Authentication authentication) {

        if (authentication == null ||
                authentication.getName() == null) {
            return null;
        }

        return userService
                .getUserByEmail(authentication.getName())
                .orElse(null);
    }

    private void applyRequest(
            StudentProfile profile,
            StudentProfileRequest request) {

        profile.setPhone(request.getPhone());
        profile.setCollege(request.getCollege());
        profile.setDegree(request.getDegree());
        profile.setBranch(request.getBranch());
        profile.setGraduationYear(request.getGraduationYear());
        profile.setSkills(request.getSkills());
    }

    private ProfileResponse toResponse(StudentProfile profile) {

        return new ProfileResponse(
                profile.getProfileId(),
                profile.getPhone(),
                profile.getCollege(),
                profile.getDegree(),
                profile.getBranch(),
                profile.getGraduationYear(),
                profile.getSkills());
    }

    // Safe profile response
    public static class ProfileResponse {

        private Integer profileId;
        private String phone;
        private String college;
        private String degree;
        private String branch;
        private Integer graduationYear;
        private String skills;

        public ProfileResponse(
                Integer profileId,
                String phone,
                String college,
                String degree,
                String branch,
                Integer graduationYear,
                String skills) {

            this.profileId = profileId;
            this.phone = phone;
            this.college = college;
            this.degree = degree;
            this.branch = branch;
            this.graduationYear = graduationYear;
            this.skills = skills;
        }

        public Integer getProfileId() {
            return profileId;
        }

        public String getPhone() {
            return phone;
        }

        public String getCollege() {
            return college;
        }

        public String getDegree() {
            return degree;
        }

        public String getBranch() {
            return branch;
        }

        public Integer getGraduationYear() {
            return graduationYear;
        }

        public String getSkills() {
            return skills;
        }
    }
}
