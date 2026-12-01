
package interview_platform.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class StudentProfileRequest {

    @Pattern(regexp = "^[+]?[0-9]{10,15}$", message = "Phone number must contain 10 to 15 digits, with an optional leading +")
    private String phone;

    @NotBlank(message = "College name is required")
    @Size(max = 255, message = "College name cannot exceed 255 characters")
    private String college;

    @NotBlank(message = "Degree is required")
    @Size(max = 255, message = "Degree cannot exceed 255 characters")
    private String degree;

    @NotBlank(message = "Branch is required")
    @Size(max = 255, message = "Branch cannot exceed 255 characters")
    private String branch;

    @NotNull(message = "Graduation year is required")
    @Min(value = 2000, message = "Graduation year must be 2000 or later")
    @Max(value = 2100, message = "Graduation year cannot exceed 2100")
    private Integer graduationYear;

    @Size(max = 10000, message = "Skills cannot exceed 10000 characters")
    private String skills;

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getCollege() {
        return college;
    }

    public void setCollege(String college) {
        this.college = college;
    }

    public String getDegree() {
        return degree;
    }

    public void setDegree(String degree) {
        this.degree = degree;
    }

    public String getBranch() {
        return branch;
    }

    public void setBranch(String branch) {
        this.branch = branch;
    }

    public Integer getGraduationYear() {
        return graduationYear;
    }

    public void setGraduationYear(Integer graduationYear) {
        this.graduationYear = graduationYear;
    }

    public String getSkills() {
        return skills;
    }

    public void setSkills(String skills) {
        this.skills = skills;
    }
}
