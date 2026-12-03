import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  clearAptitudeSessionStorage,
  clearAuthSession,
  clearMockInterviewSessionStorage,
  getCurrentUser,
  getStoredToken,
  getStoredUser,
  normalizeApiError,
  saveAuthSession,
  saveStoredUser,
} from "../api/client.js";
import { AuthContext } from "./authContext.js";

function sanitizeUser(data) {
  if (!data || typeof data !== "object") {
    return null;
  }
  return {
    userId: data.userId ?? null,
    name: typeof data.name === "string" ? data.name : "",
    email: typeof data.email === "string" ? data.email : "",
    role: typeof data.role === "string" ? data.role : "student",
  };
}

export function AuthProvider({ children }) {
  const initialToken = getStoredToken();
  const [user, setUser] = useState(() =>
    initialToken ? sanitizeUser(getStoredUser()) : null
  );
  const [userLoading, setUserLoading] = useState(() => Boolean(initialToken));
  const [userError, setUserError] = useState("");

  const loadedTokenRef = useRef(null);
  const inFlightPromiseRef = useRef(null);

  const loadAuthenticatedUser = useCallback(async ({ force = false } = {}) => {
    const token = getStoredToken();
    if (!token) {
      loadedTokenRef.current = null;
      setUser(null);
      setUserLoading(false);
      setUserError("");
      return null;
    }

    if (!force && loadedTokenRef.current === token) {
      setUserLoading(false);
      return sanitizeUser(getStoredUser());
    }

    if (inFlightPromiseRef.current) {
      return inFlightPromiseRef.current;
    }

    setUserLoading(true);
    setUserError("");

    const requestPromise = getCurrentUser()
      .then((me) => {
        const sanitized = sanitizeUser(me);
        loadedTokenRef.current = token;
        if (sanitized) {
          saveStoredUser(sanitized);
          setUser(sanitized);
        }
        setUserError("");
        return sanitized;
      })
      .catch((error) => {
        const normalized = normalizeApiError(error);
        if (normalized.status === 401) {
          loadedTokenRef.current = null;
          setUser(null);
          return null;
        }
        setUserError(normalized.message);
        return null;
      })
      .finally(() => {
        inFlightPromiseRef.current = null;
        setUserLoading(false);
      });

    inFlightPromiseRef.current = requestPromise;
    return requestPromise;
  }, []);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      return undefined;
    }

    let active = true;

    getCurrentUser()
      .then((me) => {
        if (!active) {
          return;
        }
        const sanitized = sanitizeUser(me);
        loadedTokenRef.current = token;
        if (sanitized) {
          saveStoredUser(sanitized);
          setUser(sanitized);
        }
        setUserError("");
      })
      .catch((error) => {
        if (!active) {
          return;
        }
        const normalized = normalizeApiError(error);
        if (normalized.status === 401) {
          loadedTokenRef.current = null;
          setUser(null);
        } else {
          setUserError(normalized.message);
        }
      })
      .finally(() => {
        if (active) {
          setUserLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const syncAuthFromStorage = () => {
      const token = getStoredToken();
      if (!token) {
        loadedTokenRef.current = null;
        inFlightPromiseRef.current = null;
        setUser(null);
        setUserLoading(false);
        setUserError("");
      } else {
        setUser((prev) => prev || sanitizeUser(getStoredUser()));
      }
    };

    window.addEventListener("storage", syncAuthFromStorage);
    window.addEventListener("pageshow", syncAuthFromStorage);

    return () => {
      window.removeEventListener("storage", syncAuthFromStorage);
      window.removeEventListener("pageshow", syncAuthFromStorage);
    };
  }, []);

  const completeLogin = useCallback(
    async ({ token, userId, name, email, role }) => {
      if (!token) {
        return null;
      }

      const previousUser = getStoredUser();
      const nextUser = sanitizeUser({ userId, name, email, role });
      const accountChanged =
        !previousUser ||
        (nextUser?.userId != null && previousUser.userId !== nextUser.userId) ||
        (nextUser?.email && previousUser.email !== nextUser.email);

      if (accountChanged) {
        clearMockInterviewSessionStorage();
        clearAptitudeSessionStorage();
      }

      saveAuthSession({ token, userId, name, email, role });
      loadedTokenRef.current = null;
      setUser(nextUser);
      setUserError("");

      return loadAuthenticatedUser({ force: true });
    },
    [loadAuthenticatedUser]
  );

  const logout = useCallback(() => {
    clearAuthSession();
    clearMockInterviewSessionStorage();
    clearAptitudeSessionStorage();
    loadedTokenRef.current = null;
    inFlightPromiseRef.current = null;
    setUser(null);
    setUserLoading(false);
    setUserError("");
  }, []);

  const value = useMemo(
    () => ({
      user,
      userLoading,
      userError,
      isAuthenticated: Boolean(getStoredToken()),
      refreshUser: () => loadAuthenticatedUser({ force: true }),
      ensureUserLoaded: () => loadAuthenticatedUser({ force: false }),
      completeLogin,
      logout,
    }),
    [user, userLoading, userError, loadAuthenticatedUser, completeLogin, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthProvider;
