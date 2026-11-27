package interview_platform.service;

import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class AtsScoringService {

    private final Map<String, List<String>> roleSkills =
            new LinkedHashMap<>();

    public AtsScoringService() {
        roleSkills.put("Java Developer", List.of(
                "Java", "OOP", "Spring Boot", "SQL",
                "REST API", "Data Structures", "Git"
        ));

        roleSkills.put("Python Developer", List.of(
                "Python", "SQL", "REST API", "Git",
                "Data Structures", "OOP", "Flask"
        ));

        roleSkills.put("Web Developer", List.of(
                "HTML", "CSS", "JavaScript", "React",
                "REST API", "SQL", "Git"
        ));

        roleSkills.put("AI/ML Engineer", List.of(
                "Python", "Machine Learning", "Deep Learning",
                "Data Analysis", "SQL", "NumPy", "Pandas"
        ));

        roleSkills.put("Cybersecurity Analyst", List.of(
                "Cybersecurity", "Networking", "Linux",
                "Python", "Threat Detection", "SIEM", "OWASP"
        ));

        roleSkills.put("Software Developer", List.of(
                "Java", "Python", "OOP", "SQL",
                "Data Structures", "REST API", "Git"
        ));
    }

    public Map<String, Object> analyze(
            String resumeText,
            String selectedRole) {

        if (resumeText == null || resumeText.isBlank()) {
            throw new IllegalArgumentException(
                    "Resume text is empty. Please upload a readable PDF.");
        }

        if (selectedRole == null
                || !roleSkills.containsKey(selectedRole)) {
            throw new IllegalArgumentException(
                    "Invalid job role. Please select a supported role.");
        }

        String text = resumeText.toLowerCase(Locale.ROOT);

        List<String> requiredSkills = roleSkills.get(selectedRole);
        List<String> skillsFound = new ArrayList<>();
        List<String> missingSkills = new ArrayList<>();

        for (String skill : requiredSkills) {
            if (containsSkill(text, skill)) {
                skillsFound.add(skill);
            } else {
                missingSkills.add(skill);
            }
        }

        // Skill match contributes 70 points.
        double skillScore =
                (skillsFound.size() * 70.0) / requiredSkills.size();

        // Resume section completeness contributes 30 points.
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
                Math.min(100.0, skillScore + sectionScore) * 100.0
        ) / 100.0;

        List<String> strengths = new ArrayList<>();
        List<String> weaknesses = new ArrayList<>();
        List<String> suggestions = new ArrayList<>();

        if (!skillsFound.isEmpty()) {
            strengths.add("Matched " + skillsFound.size()
                    + " of " + requiredSkills.size()
                    + " skills for " + selectedRole + ".");
        }

        if (sections.get("Projects")) {
            strengths.add("Project information is present.");
        }

        if (sections.get("Education")) {
            strengths.add("Education information is present.");
        }

        if (missingSkills.isEmpty()) {
            strengths.add("All listed role-specific skills were detected.");
        } else {
            weaknesses.add("Some required role-specific skills were not detected.");
            suggestions.add("If you genuinely have these skills, include relevant "
                    + "evidence in your resume: "
                    + String.join(", ", missingSkills) + ".");
        }

        for (Map.Entry<String, Boolean> section : sections.entrySet()) {
            if (!section.getValue()) {
                weaknesses.add(section.getKey() + " section was not detected.");
                suggestions.add("Consider adding a clear "
                        + section.getKey().toLowerCase(Locale.ROOT)
                        + " section if relevant to your background.");
            }
        }

        if (suggestions.isEmpty()) {
            suggestions.add("Review the job description and tailor your resume "
                    + "to its actual requirements.");
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("selectedRole", selectedRole);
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
                "Heuristic estimate based on detected skills and resume sections; "
                + "not an official ATS score or a guarantee of hiring outcomes.");

        return result;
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

        // Use boundaries for short terms to reduce accidental matches.
        if (normalizedSkill.equals("sql")
                || normalizedSkill.equals("git")
                || normalizedSkill.equals("ai")) {
            return java.util.regex.Pattern.compile(
                    "(?<![a-z0-9])"
                            + java.util.regex.Pattern.quote(normalizedSkill)
                            + "(?![a-z0-9])")
                    .matcher(text)
                    .find();
        }

        return text.contains(normalizedSkill);
    }
}