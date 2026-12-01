
package interview_platform.service;

import interview_platform.entity.StudentProfile;
import interview_platform.repository.StudentProfileRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
public class StudentProfileService {

    private final StudentProfileRepository profileRepository;

    public StudentProfileService(
            StudentProfileRepository profileRepository) {

        this.profileRepository = profileRepository;
    }

    public Optional<StudentProfile> getProfileByUserId(Integer userId) {
        return profileRepository.findByUserUserId(userId);
    }

    @Transactional
    public StudentProfile saveProfile(StudentProfile profile) {

        if (profile.getUser() == null ||
                profile.getUser().getUserId() == null) {
            throw new IllegalArgumentException("Valid user is required");
        }

        if (profileRepository.findByUserUserId(
                profile.getUser().getUserId()).isPresent()) {
            throw new IllegalStateException(
                    "Student profile already exists");
        }

        return profileRepository.save(profile);
    }

    @Transactional
    public StudentProfile updateProfile(
            Integer userId,
            String phone,
            String college,
            String degree,
            String branch,
            Integer graduationYear,
            String skills) {

        StudentProfile profile = profileRepository
                .findByUserUserId(userId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Student profile not found"));

        profile.setPhone(phone);
        profile.setCollege(college);
        profile.setDegree(degree);
        profile.setBranch(branch);
        profile.setGraduationYear(graduationYear);
        profile.setSkills(skills);

        return profileRepository.save(profile);
    }
}
