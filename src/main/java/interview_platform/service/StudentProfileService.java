package interview_platform.service;

import interview_platform.entity.StudentProfile;
import interview_platform.repository.StudentProfileRepository;
import org.springframework.stereotype.Service;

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

    public StudentProfile saveProfile(StudentProfile profile) {
        return profileRepository.save(profile);
    }
}