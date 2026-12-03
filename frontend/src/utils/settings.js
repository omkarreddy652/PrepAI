import {
  changeUserPassword,
  normalizeAcademicProfile,
  normalizeApiError,
  saveAcademicProfile,
  updateUserName,
} from "../api/profileApi.js";

export const EMPTY_PASSWORD_FORM = Object.freeze({
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
});

export const NOTIFICATION_CAPABILITY = Object.freeze({
  supported: false,
  persistenceAvailable: false,
  statusLabel: "Planned",
  notice:
    "Email delivery, push notifications, and notification preference persistence are not implemented on the server yet.",
});

export const NOTIFICATION_OPTIONS = Object.freeze([
  Object.freeze({
    key: "email",
    title: "Email Notifications",
    description: "Email delivery is not available yet.",
    available: false,
  }),
  Object.freeze({
    key: "testReminders",
    title: "Test Reminders",
    description: "Scheduled reminder delivery is not available yet.",
    available: false,
  }),
  Object.freeze({
    key: "interviewUpdates",
    title: "Interview Updates",
    description: "Automated session alerts are not available yet.",
    available: false,
  }),
  Object.freeze({
    key: "recommendations",
    title: "Learning Recommendations",
    description: "Digest delivery is not available yet.",
    available: false,
  }),
]);

const PHONE_PATTERN = /^[+]?[0-9]{10,15}$/;

export function createProfileSnapshot({ user, academicProfile } = {}) {
  const normalizedAcademic = normalizeAcademicProfile(academicProfile);
  return {
    name: typeof user?.name === "string" ? user.name : "",
    email: typeof user?.email === "string" ? user.email : "",
    college: normalizedAcademic.college,
    phone: normalizedAcademic.phone,
    degree: normalizedAcademic.degree,
    branch: normalizedAcademic.branch,
    graduationYear: normalizedAcademic.graduationYear,
    skills: normalizedAcademic.skills,
  };
}

export function hasAcademicFieldsInput(values = {}) {
  return Boolean(
    String(values.phone ?? "").trim() ||
      String(values.college ?? "").trim() ||
      String(values.degree ?? "").trim() ||
      String(values.branch ?? "").trim() ||
      String(values.graduationYear ?? "").trim() ||
      String(values.skills ?? "").trim()
  );
}

export function hasAcademicChanges(current = {}, saved = {}) {
  return (
    String(current.phone ?? "").trim() !== String(saved.phone ?? "").trim() ||
    String(current.college ?? "").trim() !== String(saved.college ?? "").trim() ||
    String(current.degree ?? "").trim() !== String(saved.degree ?? "").trim() ||
    String(current.branch ?? "").trim() !== String(saved.branch ?? "").trim() ||
    String(current.graduationYear ?? "").trim() !==
      String(saved.graduationYear ?? "").trim() ||
    String(current.skills ?? "").trim() !== String(saved.skills ?? "").trim()
  );
}

export function validateProfileForm(
  values = {},
  { hasAcademicProfile = false } = {}
) {
  const errors = {};
  const trimmedName = String(values.name ?? "").trim();

  if (!trimmedName) {
    errors.name = "Full name is required.";
  } else if (trimmedName.length > 100) {
    errors.name = "Full name must not exceed 100 characters.";
  }

  const shouldValidateAcademic =
    Boolean(hasAcademicProfile) || hasAcademicFieldsInput(values);

  if (shouldValidateAcademic) {
    const trimmedPhone = String(values.phone ?? "").trim();
    const trimmedCollege = String(values.college ?? "").trim();
    const trimmedDegree = String(values.degree ?? "").trim();
    const trimmedBranch = String(values.branch ?? "").trim();
    const trimmedYear = String(values.graduationYear ?? "").trim();
    const trimmedSkills = String(values.skills ?? "").trim();

    if (trimmedPhone && !PHONE_PATTERN.test(trimmedPhone)) {
      errors.phone =
        "Phone number must contain 10 to 15 digits, with an optional leading +.";
    }

    if (!trimmedCollege) {
      errors.college = "College / University is required.";
    } else if (trimmedCollege.length > 255) {
      errors.college = "College / University must not exceed 255 characters.";
    }

    if (!trimmedDegree) {
      errors.degree = "Degree is required.";
    } else if (trimmedDegree.length > 255) {
      errors.degree = "Degree must not exceed 255 characters.";
    }

    if (!trimmedBranch) {
      errors.branch = "Branch is required.";
    } else if (trimmedBranch.length > 255) {
      errors.branch = "Branch must not exceed 255 characters.";
    }

    if (!trimmedYear) {
      errors.graduationYear = "Graduation year is required.";
    } else if (!/^\d{4}$/.test(trimmedYear)) {
      errors.graduationYear =
        "Enter a valid 4-digit graduation year between 2000 and 2100.";
    } else {
      const yearNum = Number.parseInt(trimmedYear, 10);
      if (yearNum < 2000 || yearNum > 2100) {
        errors.graduationYear =
          "Graduation year must be between 2000 and 2100.";
      }
    }

    if (trimmedSkills.length > 10000) {
      errors.skills = "Skills must not exceed 10000 characters.";
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export async function saveProfileSection({
  formValues,
  savedSnapshot,
  hasAcademicProfile,
  refreshUser,
  api = { updateUserName, saveAcademicProfile },
}) {
  const validation = validateProfileForm(formValues, { hasAcademicProfile });
  if (!validation.isValid) {
    return {
      ok: false,
      kind: "validation",
      message: "Please review the highlighted profile fields.",
      fieldErrors: validation.errors,
      updatedSnapshot: savedSnapshot,
      hasAcademicProfile,
      partialUserSaved: false,
    };
  }

  const trimmedFormName = String(formValues.name ?? "").trim();
  const trimmedSavedName = String(savedSnapshot?.name ?? "").trim();
  const nameChanged = trimmedFormName !== trimmedSavedName;
  const academicChanged =
    hasAcademicChanges(formValues, savedSnapshot) ||
    (!hasAcademicProfile && hasAcademicFieldsInput(formValues));

  if (!nameChanged && !academicChanged) {
    return {
      ok: true,
      kind: "noop",
      message: "No profile changes to save.",
      fieldErrors: {},
      updatedSnapshot: savedSnapshot,
      hasAcademicProfile,
      partialUserSaved: false,
    };
  }

  let nextSnapshot = { ...savedSnapshot };
  let nextHasAcademicProfile = hasAcademicProfile;
  let userUpdated = false;

  try {
    if (nameChanged) {
      const updatedUser = await api.updateUserName(trimmedFormName);
      nextSnapshot = {
        ...nextSnapshot,
        name:
          typeof updatedUser?.name === "string"
            ? updatedUser.name
            : trimmedFormName,
      };
      userUpdated = true;
      if (typeof refreshUser === "function") {
        await refreshUser();
      }
    }

    if (academicChanged) {
      const result = await api.saveAcademicProfile(
        formValues,
        hasAcademicProfile
      );
      nextHasAcademicProfile = Boolean(result?.exists);
      nextSnapshot = {
        ...nextSnapshot,
        phone: result?.profile?.phone ?? String(formValues.phone ?? "").trim(),
        college:
          result?.profile?.college ?? String(formValues.college ?? "").trim(),
        degree:
          result?.profile?.degree ?? String(formValues.degree ?? "").trim(),
        branch:
          result?.profile?.branch ?? String(formValues.branch ?? "").trim(),
        graduationYear:
          result?.profile?.graduationYear ??
          String(formValues.graduationYear ?? "").trim(),
        skills:
          result?.profile?.skills ?? String(formValues.skills ?? "").trim(),
      };
    }

    return {
      ok: true,
      kind: "success",
      message:
        !hasAcademicProfile && nextHasAcademicProfile
          ? "Profile created and saved successfully."
          : "Profile updated successfully.",
      fieldErrors: {},
      updatedSnapshot: nextSnapshot,
      hasAcademicProfile: nextHasAcademicProfile,
      partialUserSaved: userUpdated,
    };
  } catch (error) {
    const normalized = normalizeApiError(error);
    return {
      ok: false,
      kind: "error",
      message: normalized.message,
      fieldErrors: normalized.fieldErrors || {},
      updatedSnapshot: nextSnapshot,
      hasAcademicProfile: nextHasAcademicProfile,
      partialUserSaved: userUpdated,
    };
  }
}

export function validatePasswordForm(values = {}) {
  const errors = {};
  const currentPassword = String(values.currentPassword ?? "");
  const newPassword = String(values.newPassword ?? "");
  const confirmPassword = String(values.confirmPassword ?? "");

  if (!currentPassword.trim()) {
    errors.currentPassword = "Current password is required.";
  }

  if (!newPassword.trim()) {
    errors.newPassword = "New password is required.";
  } else if (newPassword.length < 6) {
    errors.newPassword = "New password must be at least 6 characters.";
  } else if (newPassword.length > 128) {
    errors.newPassword = "New password must not exceed 128 characters.";
  } else if (currentPassword && newPassword === currentPassword) {
    errors.newPassword =
      "New password must be different from your current password.";
  }

  if (!confirmPassword) {
    errors.confirmPassword = "Please confirm your new password.";
  } else if (newPassword !== confirmPassword) {
    errors.confirmPassword = "New password and confirmation do not match.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export async function submitPasswordChange({
  passwordValues,
  api = { changeUserPassword },
}) {
  const validation = validatePasswordForm(passwordValues);
  if (!validation.isValid) {
    const firstError =
      Object.values(validation.errors)[0] ||
      "Please check your password entries.";
    return {
      ok: false,
      kind: "validation",
      message: firstError,
      fieldErrors: validation.errors,
    };
  }

  try {
    const response = await api.changeUserPassword({
      currentPassword: passwordValues.currentPassword,
      newPassword: passwordValues.newPassword,
    });
    return {
      ok: true,
      kind: "success",
      message:
        typeof response?.message === "string" && response.message.trim()
          ? response.message.trim()
          : "Password updated successfully.",
      fieldErrors: {},
      resetValues: { ...EMPTY_PASSWORD_FORM },
    };
  } catch (error) {
    const normalized = normalizeApiError(error);
    return {
      ok: false,
      kind: "error",
      message: normalized.message,
      fieldErrors: normalized.fieldErrors || {},
    };
  }
}
