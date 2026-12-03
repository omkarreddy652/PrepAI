import apiClient, { normalizeApiError } from "../api/client.js";

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MAX_NAME_LENGTH = 100;
export const MAX_EMAIL_LENGTH = 150;
export const REGISTRATION_SUCCESS_MESSAGE =
  "Registration successful! Please log in using your registered email and password.";

export function validateRegistrationForm({
  name = "",
  email = "",
  password = "",
  confirmPassword = "",
  termsAccepted = false,
} = {}) {
  const errors = {};
  const trimmedName = String(name).trim();
  const normalizedEmail = String(email).trim().toLowerCase();

  if (!trimmedName) {
    errors.name = "Full name is required.";
  } else if (trimmedName.length > MAX_NAME_LENGTH) {
    errors.name = `Full name must not exceed ${MAX_NAME_LENGTH} characters.`;
  }

  if (!normalizedEmail) {
    errors.email = "Email address is required.";
  } else if (normalizedEmail.length > MAX_EMAIL_LENGTH) {
    errors.email = `Email address must not exceed ${MAX_EMAIL_LENGTH} characters.`;
  } else if (!EMAIL_PATTERN.test(normalizedEmail)) {
    errors.email = "Please enter a valid email address.";
  }

  if (!password) {
    errors.password = "Password is required.";
  } else if (password.length < 6) {
    errors.password = "Password must be at least 6 characters.";
  }

  if (!confirmPassword) {
    errors.confirmPassword = "Please confirm your password.";
  } else if (password !== confirmPassword) {
    errors.confirmPassword = "Passwords do not match.";
  }

  if (!termsAccepted) {
    errors.terms = "You must accept the Terms of Service and Privacy Policy.";
  }

  return { errors, trimmedName, normalizedEmail };
}

export function validateLoginForm({ email = "", password = "" } = {}) {
  const errors = {};
  const normalizedEmail = String(email).trim().toLowerCase();

  if (!normalizedEmail) {
    errors.email = "Email address is required.";
  } else if (!EMAIL_PATTERN.test(normalizedEmail)) {
    errors.email = "Please enter a valid email address.";
  }

  if (!password) {
    errors.password = "Password is required.";
  }

  return { errors, normalizedEmail };
}

/**
 * Registers a new user via POST /api/users/register without logging them in or storing a JWT.
 */
export async function submitRegistrationOnly({
  name,
  email,
  password,
  postFn = (url, body) => apiClient.post(url, body),
}) {
  try {
    await postFn("/users/register", {
      name,
      email,
      password,
    });
    return {
      ok: true,
      registeredEmail: email,
      message: REGISTRATION_SUCCESS_MESSAGE,
    };
  } catch (error) {
    const normalized = normalizeApiError(error);
    return {
      ok: false,
      message: normalized.message,
      fieldErrors: normalized.fieldErrors || null,
    };
  }
}

/**
 * Authenticates a user via POST /api/auth/login and commits the session via completeLoginFn.
 */
export async function submitManualLogin({
  email,
  password,
  postFn = (url, body) => apiClient.post(url, body),
  completeLoginFn,
}) {
  try {
    const response = await postFn("/auth/login", {
      email,
      password,
    });

    const { token, userId, name, email: responseEmail, role } = response?.data || {};
    if (!token) {
      return {
        ok: false,
        message: "Login response did not include an authentication token.",
      };
    }

    if (typeof completeLoginFn === "function") {
      await completeLoginFn({
        token,
        userId,
        name,
        email: responseEmail,
        role,
      });
    }

    return { ok: true };
  } catch (error) {
    const normalized = normalizeApiError(error);
    return {
      ok: false,
      message: normalized.message,
    };
  }
}
