package interview_platform.controller;

import interview_platform.entity.StudentProfile;
import interview_platform.entity.User;
import interview_platform.service.StudentProfileService;
import interview_platform.service.UserService;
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

        String email = authentication.getName();

        User user = userService
                .getUserByEmail(email)
                .orElse(null);

        if (user == null) {
            return ResponseEntity
                    .status(HttpStatus.NOT_FOUND)
                    .body("User not found");
        }

        StudentProfile profile = profileService
                .getProfileByUserId(user.getUserId())
                .orElse(null);

        if (profile == null) {
            return ResponseEntity
                    .status(HttpStatus.NOT_FOUND)
                    .body("Student profile not found");
        }

        return ResponseEntity.ok(
                new ProfileResponse(
                        profile.getProfileId(),
                        profile.getPhone(),
                        profile.getCollege(),
                        profile.getDegree(),
                        profile.getBranch(),
                        profile.getGraduationYear(),
                        profile.getSkills()
                )
        );
    }

    // Create logged-in student's profile
    @PostMapping
    public ResponseEntity<?> createProfile(
            Authentication authentication,
            @RequestBody StudentProfile profile) {

        String email = authentication.getName();

        User user = userService
                .getUserByEmail(email)
                .orElse(null);

        if (user == null) {
            return ResponseEntity
                    .status(HttpStatus.NOT_FOUND)
                    .body("User not found");
        }

        if (profileService
                .getProfileByUserId(user.getUserId())
                .isPresent()) {

            return ResponseEntity
                    .status(HttpStatus.CONFLICT)
                    .body("Student profile already exists");
        }

        profile.setUser(user);

        StudentProfile savedProfile =
                profileService.saveProfile(profile);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(
                        new ProfileResponse(
                                savedProfile.getProfileId(),
                                savedProfile.getPhone(),
                                savedProfile.getCollege(),
                                savedProfile.getDegree(),
                                savedProfile.getBranch(),
                                savedProfile.getGraduationYear(),
                                savedProfile.getSkills()
                        )
                );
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