import axios from "axios";

export const TOKEN_STORAGE_KEY = "prepai_token";
export const USER_STORAGE_KEY = "prepai_user";

export function getStoredToken() {
  try {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token || !token.trim()) {
      return null;
    }

    if (isJwtExpired(token)) {
      clearAuthSession();
      clearMockInterviewSessionStorage();
      clearAptitudeSessionStorage();
      return null;
    }

    return token;
  } catch {
    return null;
  }
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveStoredUser({ userId, name, email, role }) {
  try {
    localStorage.setItem(
      USER_STORAGE_KEY,
      JSON.stringify({
        userId: userId ?? null,
        name: name ?? "",
        email: email ?? "",
        role: role ?? "student",
      })
    );
  } catch {
    // Ignore storage access errors.
  }
}

export function saveAuthSession({ token, userId, name, email, role }) {
  if (!token) {
    return;
  }
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
  saveStoredUser({ userId, name, email, role });
}

export const APTITUDE_SESSION_PREFIX = "prepai_aptitude_";
export const APTITUDE_ATTEMPT_STORAGE_PREFIX = "prepai_aptitude_attempt_";

export function buildAptitudeAttemptStorageKey(userId) {
  return `${APTITUDE_ATTEMPT_STORAGE_PREFIX}${userId ?? "anonymous"}`;
}

function clearSessionStorageByPrefixes(prefixes) {
  try {
    if (typeof window === "undefined" || !window.sessionStorage) {
      return;
    }
    const keysToRemove = [];
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const key = window.sessionStorage.key(i);
      if (key && prefixes.some((prefix) => key.startsWith(prefix))) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((key) => window.sessionStorage.removeItem(key));
  } catch {
    // Ignore storage access errors.
  }
}

export function clearMockInterviewSessionStorage() {
  clearSessionStorageByPrefixes(["prepai_mock_draft_", "prepai_mock_pos_"]);
}

export function clearAptitudeSessionStorage() {
  clearSessionStorageByPrefixes([APTITUDE_SESSION_PREFIX]);
}

export function clearAuthSession() {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
  } catch {
    // Ignore storage access errors.
  }
}

export async function getCurrentUser() {
  const response = await apiClient.get("/users/me");
  return response.data;
}

export function isAuthenticated() {
  return Boolean(getStoredToken());
}

function isJwtExpired(token) {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) {
      return false;
    }
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    const payload = JSON.parse(jsonPayload);
    if (typeof payload.exp === "number") {
      return Date.now() >= payload.exp * 1000;
    }
    return false;
  } catch {
    return false;
  }
}

export function normalizeApiError(error) {
  if (!error) {
    return {
      status: 0,
      message: "An unexpected error occurred.",
      fieldErrors: null,
    };
  }

  if (error.code === "ECONNABORTED") {
    return {
      status: 408,
      message: "The request timed out. Please try again.",
      fieldErrors: null,
    };
  }

  if (!error.response) {
    return {
      status: 0,
      message: "Unable to reach the server. Please check your connection and try again.",
      fieldErrors: null,
    };
  }

  const { status, data } = error.response;
  let message = "Request failed. Please try again.";
  let fieldErrors = null;

  if (typeof data === "string" && data.trim()) {
    message = data.trim();
  } else if (data && typeof data === "object") {
    if (typeof data.message === "string" && data.message.trim()) {
      message = data.message.trim();
    } else if (typeof data.error === "string" && data.error.trim()) {
      message = data.error.trim();
    }
    if (data.errors && typeof data.errors === "object") {
      fieldErrors = data.errors;
    }
  }

  if (status === 401 && message === "Request failed. Please try again.") {
    message = "Authentication required. Please sign in.";
  } else if (status === 403 && message === "Request failed. Please try again.") {
    message = "You do not have permission to perform this action.";
  }

  return { status, message, fieldErrors };
}

const apiClient = axios.create({
  baseURL: "/api",
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
    if (token) {
      config.headers = config.headers || {};
      if (!config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || "";
    const isAuthAttempt =
      requestUrl.includes("/auth/login") || requestUrl.includes("/users/register");

    if (status === 401 && !isAuthAttempt) {
      clearAuthSession();
      clearMockInterviewSessionStorage();
      clearAptitudeSessionStorage();
      const path = window.location.pathname;
      if (path !== "/login" && path !== "/register") {
        window.location.assign("/login");
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
