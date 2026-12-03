
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "./context/authContext.js";
import {
  submitManualLogin,
  submitRegistrationOnly,
  validateLoginForm,
  validateRegistrationForm,
} from "./utils/authFlow.js";

import {
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  User,
  GraduationCap,
  ArrowRight,
  Sparkles,
  CheckCircle2,
} from "lucide-react";

import "./Login.css";

function Login({ initialMode = "login" }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { completeLogin } = useAuth();

  // The route determines whether Login or Register is displayed.
  const isRegister = initialMode === "register";

  useEffect(() => {
    document.title = isRegister ? "Create Account — PrepAI" : "Sign In — PrepAI";
  }, [isRegister]);

  const fromLocation = location.state?.from;
  const redirectPath =
    fromLocation?.pathname &&
    fromLocation.pathname.startsWith("/") &&
    !fromLocation.pathname.startsWith("//") &&
    fromLocation.pathname !== "/login" &&
    fromLocation.pathname !== "/register"
      ? `${fromLocation.pathname}${fromLocation.search || ""}${fromLocation.hash || ""}`
      : "/dashboard";
  const safeNavigationState = fromLocation ? { from: fromLocation } : undefined;

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  const updateField = (event) => {
    const { name, value } = event.target;

    setForm((previousForm) => ({
      ...previousForm,
      [name]: value,
    }));

    setFieldErrors((prev) => {
      if (!prev[name]) {
        return prev;
      }
      const next = { ...prev };
      delete next[name];
      return next;
    });
    setMessage("");
    setIsError(false);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submittingRef.current || isSubmitting) {
      return;
    }

    if (isRegister) {
      const { errors, trimmedName, normalizedEmail } = validateRegistrationForm({
        name: form.name,
        email: form.email,
        password: form.password,
        confirmPassword: form.confirmPassword,
        termsAccepted,
      });
      const firstError = Object.values(errors)[0];
      if (firstError) {
        setFieldErrors(errors);
        setIsError(true);
        setMessage(firstError);
        return;
      }

      submittingRef.current = true;
      setFieldErrors({});
      setMessage("");
      setIsError(false);
      setIsSubmitting(true);

      try {
        const result = await submitRegistrationOnly({
          name: trimmedName,
          email: normalizedEmail,
          password: form.password,
        });

        if (!result.ok) {
          if (result.fieldErrors) {
            setFieldErrors(result.fieldErrors);
          }
          setIsError(true);
          setMessage(result.message);
          return;
        }

        // Registration succeeded: do not authenticate automatically; send user to Login with email prefilled.
        setForm({
          name: "",
          email: result.registeredEmail,
          password: "",
          confirmPassword: "",
        });
        setTermsAccepted(false);
        setFieldErrors({});
        setShowPassword(false);
        setShowConfirmPassword(false);
        setIsError(false);
        setMessage(result.message);
        navigate("/login", { replace: true, state: safeNavigationState });
      } finally {
        submittingRef.current = false;
        setIsSubmitting(false);
      }
      return;
    }

    const { errors, normalizedEmail } = validateLoginForm({
      email: form.email,
      password: form.password,
    });
    const firstLoginError = Object.values(errors)[0];
    if (firstLoginError) {
      setFieldErrors(errors);
      setIsError(true);
      setMessage(firstLoginError);
      return;
    }

    submittingRef.current = true;
    setFieldErrors({});
    setMessage("");
    setIsError(false);
    setIsSubmitting(true);

    try {
      const result = await submitManualLogin({
        email: normalizedEmail,
        password: form.password,
        completeLoginFn: completeLogin,
      });

      if (!result.ok) {
        setIsError(true);
        setMessage(result.message);
        return;
      }

      navigate(redirectPath, { replace: true });
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const switchMode = (registerMode) => {
    if (submittingRef.current || isSubmitting) {
      return;
    }
    setMessage("");
    setIsError(false);
    setFieldErrors({});
    setShowPassword(false);
    setShowConfirmPassword(false);
    setTermsAccepted(false);
    setForm((prev) => ({
      ...prev,
      password: "",
      confirmPassword: "",
    }));

    navigate(registerMode ? "/register" : "/login", { state: safeNavigationState });
  };

  return (
    <div className="auth-page">

      {/* LEFT BRANDING SECTION */}

      <section className="auth-visual">

        <div className="auth-brand">
          <div className="auth-logo">P</div>
          <span>PrepAI</span>
        </div>

        <div className="visual-content">

          <div className="visual-badge">
            <Sparkles size={15} />
            Your career journey starts here
          </div>

          <h1>
            Prepare smarter.
            <br />
            <span>Interview better.</span>
            <br />
            Succeed faster.
          </h1>

          <p>
            Build confidence, sharpen your skills and get ready
            for your dream job with your personal AI interview
            preparation platform.
          </p>

          <div className="visual-features">

            <div>
              <CheckCircle2 size={18} />
              AI-powered resume analysis
            </div>

            <div>
              <CheckCircle2 size={18} />
              Interactive coding practice
            </div>

            <div>
              <CheckCircle2 size={18} />
              Personalized mock interviews
            </div>

          </div>

          <div className="career-illustration">

            <div className="illustration-orbit orbit-one" />
            <div className="illustration-orbit orbit-two" />

            <div className="illustration-card">

              <div className="illustration-card-top">

                <div className="illustration-avatar">
                  <GraduationCap size={27} />
                </div>

                <div>
                  <strong>Career Readiness</strong>
                  <span>Your growth journey</span>
                </div>

              </div>

              <div className="illustration-progress">
                <span>Preparation progress</span>
                <strong>85%</strong>
              </div>

              <div className="illustration-track">
                <div />
              </div>

              <div className="illustration-footer">
                <span>Resume</span>
                <span>Coding</span>
                <span>Interviews</span>
              </div>

            </div>

            <div className="floating-star star-one">✦</div>
            <div className="floating-star star-two">✧</div>

          </div>

        </div>

        <div className="visual-footer">
          © 2026 PrepAI. Empowering future professionals.
        </div>

      </section>

      {/* RIGHT AUTHENTICATION SECTION */}

      <main className="auth-form-section">

        <div className="auth-form-container">

          <div className="mobile-auth-brand">
            <div className="auth-logo">P</div>
            <strong>PrepAI</strong>
          </div>

          {/* HEADING */}

          <div className="auth-heading">

            <span className="auth-eyebrow">
              {isRegister ? "GET STARTED" : "WELCOME BACK"}
            </span>

            <h2>
              {isRegister
                ? "Create your account"
                : "Welcome back!"}
            </h2>

            <p>
              {isRegister
                ? "Join PrepAI and start preparing for your dream career."
                : "Sign in to continue your interview preparation journey."}
            </p>

          </div>

          {/* LOGIN / REGISTER SWITCH */}

          <div className="auth-switch">

            <button
              type="button"
              className={!isRegister ? "selected" : ""}
              aria-pressed={!isRegister}
              disabled={isSubmitting}
              onClick={() => switchMode(false)}
            >
              Sign In
            </button>

            <button
              type="button"
              className={isRegister ? "selected" : ""}
              aria-pressed={isRegister}
              disabled={isSubmitting}
              onClick={() => switchMode(true)}
            >
              Register
            </button>

          </div>

          {/* AUTHENTICATION FORM */}

          <form onSubmit={handleSubmit} className="auth-form" noValidate>

            {/* REGISTRATION FIELDS */}

            {isRegister && (
              <div className="form-field">

                <label htmlFor="name">Full Name</label>

                <div className="input-wrapper">
                  <User size={18} />

                  <input
                    id="name"
                    type="text"
                    name="name"
                    placeholder="Enter your full name"
                    value={form.name}
                    onChange={updateField}
                    autoComplete="name"
                    disabled={isSubmitting}
                  />
                </div>

                {fieldErrors.name && (
                  <span className="auth-field-error">{fieldErrors.name}</span>
                )}

              </div>
            )}

            {/* EMAIL */}

            <div className="form-field">

              <label htmlFor="email">Email Address</label>

              <div className="input-wrapper">
                <Mail size={18} />

                <input
                  id="email"
                  type="email"
                  name="email"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={updateField}
                  autoComplete="email"
                  disabled={isSubmitting}
                />
              </div>

              {fieldErrors.email && (
                <span className="auth-field-error">{fieldErrors.email}</span>
              )}

            </div>

            {/* PASSWORD */}

            <div className="form-field">

              <div className="label-row">

                <label htmlFor="password">Password</label>

                {!isRegister && (
                  <button
                    type="button"
                    className="forgot-link"
                    onClick={() =>
                      setMessage(
                        "Forgot password functionality will be implemented later."
                      )
                    }
                  >
                    Forgot password?
                  </button>
                )}

              </div>

              <div className="input-wrapper">

                <LockKeyhole size={18} />

                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={updateField}
                  autoComplete={
                    isRegister
                      ? "new-password"
                      : "current-password"
                  }
                  disabled={isSubmitting}
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((previous) => !previous)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                >
                  {showPassword
                    ? <EyeOff size={18} />
                    : <Eye size={18} />}
                </button>

              </div>

              {fieldErrors.password && (
                <span className="auth-field-error">{fieldErrors.password}</span>
              )}

            </div>

            {/* CONFIRM PASSWORD */}

            {isRegister && (
              <div className="form-field">

                <label htmlFor="confirmPassword">
                  Confirm Password
                </label>

                <div className="input-wrapper">

                  <LockKeyhole size={18} />

                  <input
                    id="confirmPassword"
                    type={
                      showConfirmPassword ? "text" : "password"
                    }
                    name="confirmPassword"
                    placeholder="Confirm your password"
                    value={form.confirmPassword}
                    onChange={updateField}
                    autoComplete="new-password"
                    disabled={isSubmitting}
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() =>
                      setShowConfirmPassword((previous) => !previous)
                    }
                    aria-label="Toggle confirm password visibility"
                  >
                    {showConfirmPassword
                      ? <EyeOff size={18} />
                      : <Eye size={18} />}
                  </button>

                </div>

                {fieldErrors.confirmPassword && (
                  <span className="auth-field-error">
                    {fieldErrors.confirmPassword}
                  </span>
                )}

              </div>
            )}

            {/* REMEMBER ME */}

            {!isRegister && (
              <label className="remember-option">
                <input type="checkbox" />
                <span>Remember me</span>
              </label>
            )}

            {/* TERMS AND CONDITIONS */}

            {isRegister && (
              <div className="form-field">
                <label className="remember-option">
                  <input
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(event) => {
                      setTermsAccepted(event.target.checked);
                      setFieldErrors((prev) => {
                        if (!prev.terms) {
                          return prev;
                        }
                        const next = { ...prev };
                        delete next.terms;
                        return next;
                      });
                      setMessage("");
                      setIsError(false);
                    }}
                    disabled={isSubmitting}
                  />
                  <span>
                    I agree to the Terms of Service and Privacy Policy.
                  </span>
                </label>
                {fieldErrors.terms && (
                  <span className="auth-field-error">{fieldErrors.terms}</span>
                )}
              </div>
            )}

            {/* MESSAGE */}

            {message && (
              <div
                className={`auth-message ${isError ? "auth-error" : ""}`}
                role={isError ? "alert" : "status"}
              >
                {message}
              </div>
            )}

            {/* SUBMIT BUTTON */}

            <button
              type="submit"
              className="auth-submit"
              disabled={isSubmitting}
            >

              {isRegister
                ? isSubmitting
                  ? "Creating Account..."
                  : "Create Account"
                : isSubmitting
                  ? "Signing In..."
                  : "Sign In"}

              <ArrowRight size={18} />

            </button>

          </form>

          {/* DIVIDER */}

          <div className="auth-divider">
            <span>OR</span>
          </div>

          {/* BOTTOM NAVIGATION */}

          <p className="auth-bottom-text">

            {isRegister
              ? "Already have an account?"
              : "Don't have an account?"}

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => switchMode(!isRegister)}
            >
              {isRegister ? "Sign In" : "Create an account"}
            </button>

          </p>

          {/* SECURITY FOOTER */}

          <div className="auth-security">
            <LockKeyhole size={14} />
            Secure authentication · Your data stays protected
          </div>

        </div>

      </main>

    </div>
  );
}

export default Login;
