import apiClient, { normalizeApiError } from "./client.js";

export { normalizeApiError };

export function normalizeAcademicProfile(data) {
  if (!data || typeof data !== "object") {
    return {
      profileId: null,
      phone: "",
      college: "",
      degree: "",
      branch: "",
      graduationYear: "",
      skills: "",
    };
  }

  return {
    profileId: data.profileId ?? null,
    phone: typeof data.phone === "string" ? data.phone : "",
    college: typeof data.college === "string" ? data.college : "",
    degree: typeof data.degree === "string" ? data.degree : "",
    branch: typeof data.branch === "string" ? data.branch : "",
    graduationYear:
      data.graduationYear !== null && data.graduationYear !== undefined
        ? String(data.graduationYear)
        : "",
    skills: typeof data.skills === "string" ? data.skills : "",
  };
}

export function buildAcademicProfilePayload(values = {}) {
  const trimmedPhone = String(values.phone ?? "").trim();
  const trimmedCollege = String(values.college ?? "").trim();
  const trimmedDegree = String(values.degree ?? "").trim();
  const trimmedBranch = String(values.branch ?? "").trim();
  const trimmedYear = String(values.graduationYear ?? "").trim();
  const trimmedSkills = String(values.skills ?? "").trim();

  const parsedYear = /^\d+$/.test(trimmedYear)
    ? Number.parseInt(trimmedYear, 10)
    : null;

  return {
    // StudentProfileRequest @Pattern allows null when omitted, but rejects "".
    phone: trimmedPhone || null,
    college: trimmedCollege,
    degree: trimmedDegree,
    branch: trimmedBranch,
    graduationYear: parsedYear,
    skills: trimmedSkills || null,
  };
}

/**
 * Loads the authenticated student's academic profile.
 * A 404 from GET /api/profile represents a new account without a created profile yet.
 */
export async function getAcademicProfile() {
  try {
    const response = await apiClient.get("/profile");
    return {
      exists: true,
      profile: normalizeAcademicProfile(response.data),
    };
  } catch (error) {
    if (error?.response?.status === 404) {
      return {
        exists: false,
        profile: normalizeAcademicProfile(null),
      };
    }
    throw error;
  }
}

export async function createAcademicProfile(values) {
  const payload = buildAcademicProfilePayload(values);
  const response = await apiClient.post("/profile", payload);
  return {
    exists: true,
    profile: normalizeAcademicProfile(response.data),
  };
}

export async function updateAcademicProfile(values) {
  const payload = buildAcademicProfilePayload(values);
  const response = await apiClient.put("/profile", payload);
  return {
    exists: true,
    profile: normalizeAcademicProfile(response.data),
  };
}

export async function saveAcademicProfile(values, exists) {
  return exists ? updateAcademicProfile(values) : createAcademicProfile(values);
}

export async function updateUserName(name) {
  const response = await apiClient.put("/users/me", {
    name: String(name ?? "").trim(),
  });
  return response.data;
}

export async function changeUserPassword({ currentPassword, newPassword }) {
  const response = await apiClient.put("/auth/change-password", {
    currentPassword: String(currentPassword ?? ""),
    newPassword: String(newPassword ?? ""),
  });
  return response.data;
}
