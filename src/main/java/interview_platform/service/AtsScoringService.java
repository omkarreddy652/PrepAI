
package interview_platform.service;

import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

@Service
public class AtsScoringService {

        private final Map<String, List<String>> roleSkills = new LinkedHashMap<>();

        private final Set<String> skillVocabulary = new LinkedHashSet<>();

        public AtsScoringService() {
                roleSkills.put("Java Developer", List.of(
                                "Java", "OOP", "Spring Boot", "SQL",
                                "REST API", "Data Structures", "Git"));

                roleSkills.put("Python Developer", List.of(
                                "Python", "SQL", "REST API", "Git",
                                "Data Structures", "OOP", "Flask"));

                roleSkills.put("Web Developer", List.of(
                                "HTML", "CSS", "JavaScript", "React",
                                "REST API", "SQL", "Git"));

                roleSkills.put("AI/ML Engineer", List.of(
                                "Python", "Machine Learning", "Deep Learning",
                                "Data Analysis", "SQL", "NumPy", "Pandas"));

                roleSkills.put("Cybersecurity Analyst", List.of(
                                "Cybersecurity", "Networking", "Linux",
                                "Python", "Threat Detection", "SIEM", "OWASP"));

                roleSkills.put("Software Developer", List.of(
                                "Java", "Python", "OOP", "SQL",
                                "Data Structures", "REST API", "Git"));

                roleSkills.values().forEach(skillVocabulary::addAll);

                skillVocabulary.addAll(List.of(
                                "C", "C++", "C#", "JavaScript", "TypeScript",
                                "HTML", "CSS", "React", "Angular", "Vue",
                                "Node.js", "Express.js", "Next.js",
                                "Spring", "Spring Boot", "Hibernate",
                                "Flask", "Django", "FastAPI",
                                "REST API", "GraphQL", "Microservices",
                                "SQL", "MySQL", "PostgreSQL", "MongoDB",
                                "Firebase", "Redis",
                                "Python", "Java", "OOP",
                                "Data Structures", "Algorithms",
                                "Machine Learning", "Deep Learning",
                                "Data Analysis", "Data Science",
                                "NumPy", "Pandas", "TensorFlow", "PyTorch",
                                "Scikit-learn", "NLP",
                                "Cybersecurity", "Networking", "Linux",
                                "Threat Detection", "SIEM", "OWASP",
                                "Docker", "Kubernetes", "AWS", "Azure",
                                "Git", "GitHub", "Jenkins",
                                "Agile", "Testing", "JUnit",
                                "Problem Solving"));
        }

        public Map<String, Object> analyze(
                        String resumeText,
                        String selectedRole) {

                return analyze(resumeText, selectedRole, null);
        }

        public Map<String, Object> analyze(
                        String resumeText,
                        String selectedRole,
                        String jobDescription) {

                if (resumeText == null || resumeText.isBlank()) {
                        throw new IllegalArgumentException(
                                        "Resume text is empty. Please upload a readable PDF.");
                }

                boolean hasJobDescription = jobDescription != null && !jobDescription.isBlank();

                boolean hasRole = selectedRole != null && !selectedRole.isBlank();

                if (!hasJobDescription && !hasRole) {
                        throw new IllegalArgumentException(
                                        "Select a job role or provide a job description.");
                }

                List<String> requiredSkills;
                String analysisTarget;

                if (hasJobDescription) {
                        if (jobDescription.length() > 20000) {
                                throw new IllegalArgumentException(
                                                "Job description must not exceed 20,000 characters.");
                        }

                        requiredSkills = extractSkills(jobDescription);

                        if (requiredSkills.isEmpty()) {
                                throw new IllegalArgumentException(
                                                "No recognised skills were found in the job description. "
                                                                + "Please provide a more detailed description.");
                        }

                        analysisTarget = hasRole
                                        ? selectedRole.trim() + " (custom job description)"
                                        : "Custom Job Description";

                } else {
                        if (!roleSkills.containsKey(selectedRole.trim())) {
                                throw new IllegalArgumentException(
                                                "Invalid job role. Please select a supported role.");
                        }

                        selectedRole = selectedRole.trim();
                        requiredSkills = roleSkills.get(selectedRole);
                        analysisTarget = selectedRole;
                }

                String text = resumeText.toLowerCase(Locale.ROOT);

                List<String> skillsFound = new ArrayList<>();
                List<String> missingSkills = new ArrayList<>();

                for (String skill : requiredSkills) {
                        if (containsSkill(text, skill)) {
                                skillsFound.add(skill);
                        } else {
                                missingSkills.add(skill);
                        }
                }

                double skillScore = (skillsFound.size() * 70.0) / requiredSkills.size();

                Map<String, Boolean> sections = new LinkedHashMap<>();

                sections.put("Summary or objective",
                                containsAny(text, "career objective", "objective",
                                                "professional summary", "profile summary"));

                sections.put("Education",
                                containsAny(text, "education", "qualification",
                                                "academic background"));

                sections.put("Projects",
                                containsAny(text, "projects", "project experience"));

                sections.put("Technical skills",
                                containsAny(text, "technical skills", "skills",
                                                "technologies"));

                sections.put("Experience, internship or certifications",
                                containsAny(text, "experience", "internship",
                                                "certifications", "certification"));

                long sectionsPresent = sections.values().stream()
                                .filter(Boolean::booleanValue)
                                .count();

                double sectionScore = sectionsPresent * 6.0;

                double atsScore = Math.round(
                                Math.min(100.0, skillScore + sectionScore) * 100.0) / 100.0;

                List<String> strengths = new ArrayList<>();
                List<String> weaknesses = new ArrayList<>();
                List<String> suggestions = new ArrayList<>();

                if (!skillsFound.isEmpty()) {
                        strengths.add("Matched " + skillsFound.size()
                                        + " of " + requiredSkills.size()
                                        + " required skills for " + analysisTarget + ".");
                }

                if (sections.get("Projects")) {
                        strengths.add("Project information is present.");
                }

                if (sections.get("Education")) {
                        strengths.add("Education information is present.");
                }

                if (missingSkills.isEmpty()) {
                        strengths.add("All detected required skills were found.");
                } else {
                        weaknesses.add(
                                        "Some required skills were not detected in the resume.");

                        suggestions.add(
                                        "If you genuinely have these skills, include relevant "
                                                        + "evidence in your resume: "
                                                        + String.join(", ", missingSkills) + ".");
                }

                for (Map.Entry<String, Boolean> section : sections.entrySet()) {
                        if (!section.getValue()) {
                                weaknesses.add(
                                                section.getKey() + " section was not detected.");

                                suggestions.add(
                                                "Consider adding a clear "
                                                                + section.getKey().toLowerCase(Locale.ROOT)
                                                                + " section if relevant to your background.");
                        }
                }

                if (suggestions.isEmpty()) {
                        suggestions.add(
                                        "Review the job requirements and tailor your resume "
                                                        + "with relevant evidence.");
                }

                Map<String, Object> result = new LinkedHashMap<>();

                result.put("selectedRole", selectedRole);
                result.put("analysisTarget", analysisTarget);
                result.put("atsScore", atsScore);
                result.put("skillsFound", String.join(", ", skillsFound));
                result.put("missingSkills", String.join(", ", missingSkills));
                result.put("strengths", String.join("; ", strengths));
                result.put("weaknesses", String.join("; ", weaknesses));
                result.put("suggestions", String.join("; ", suggestions));
                result.put("skillMatchCount", skillsFound.size());
                result.put("totalRequiredSkills", requiredSkills.size());
                result.put("sectionsPresent", sectionsPresent);
                result.put("totalSectionsChecked", sections.size());
                result.put("scoringNote",
                                "Heuristic estimate based on recognised skill keywords "
                                                + "and resume sections. It is not an official ATS score, "
                                                + "an AI evaluation, or a guarantee of hiring outcomes.");

                return result;
        }

        private List<String> extractSkills(String jobDescription) {
                String text = jobDescription.toLowerCase(Locale.ROOT);
                List<String> extractedSkills = new ArrayList<>();

                for (String skill : skillVocabulary) {
                        if (containsSkill(text, skill)) {
                                extractedSkills.add(skill);
                        }
                }

                return extractedSkills;
        }

        private boolean containsAny(String text, String... terms) {
                for (String term : terms) {
                        if (text.contains(term.toLowerCase(Locale.ROOT))) {
                                return true;
                        }
                }
                return false;
        }

        private boolean containsSkill(String text, String skill) {
                String normalizedSkill = skill.toLowerCase(Locale.ROOT);

                String regex = "(?<![a-z0-9])"
                                + Pattern.quote(normalizedSkill)
                                + "(?![a-z0-9])";

                return Pattern.compile(regex).matcher(text).find();
        }
}
