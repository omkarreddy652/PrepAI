
import { useState } from "react";
import { useNavigate } from "react-router-dom";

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

  // The route determines whether Login or Register is displayed.
  const isRegister = initialMode === "register";

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    college: "",
    password: "",
    confirmPassword: "",
  });

  const [message, setMessage] = useState("");

  const updateField = (event) => {
    const { name, value } = event.target;

    setForm((previousForm) => ({
      ...previousForm,
      [name]: value,
    }));

    setMessage("");
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (isRegister && form.password !== form.confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    if (isRegister) {
      setMessage(
        "Registration UI is ready. Backend integration is pending."
      );
    } else {
      setMessage(
        "Login UI is ready. Backend integration is pending."
      );
    }
  };

  const switchMode = (registerMode) => {
    setMessage("");
    setShowPassword(false);
    setShowConfirmPassword(false);

    navigate(registerMode ? "/register" : "/login");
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

      <section className="auth-form-section">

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
              onClick={() => switchMode(false)}
            >
              Sign In
            </button>

            <button
              type="button"
              className={isRegister ? "selected" : ""}
              onClick={() => switchMode(true)}
            >
              Register
            </button>

          </div>

          {/* AUTHENTICATION FORM */}

          <form onSubmit={handleSubmit} className="auth-form">

            {/* REGISTRATION FIELDS */}

            {isRegister && (
              <>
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
                      required
                    />
                  </div>

                </div>

                <div className="form-field">

                  <label htmlFor="college">
                    College / University
                  </label>

                  <div className="input-wrapper">
                    <GraduationCap size={18} />

                    <input
                      id="college"
                      type="text"
                      name="college"
                      placeholder="Enter your college name"
                      value={form.college}
                      onChange={updateField}
                      required
                    />
                  </div>

                </div>
              </>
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
                  required
                />
              </div>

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
                  required
                  minLength={6}
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((previous) => !previous)}
                  aria-label="Toggle password visibility"
                >
                  {showPassword
                    ? <EyeOff size={18} />
                    : <Eye size={18} />}
                </button>

              </div>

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
                    required
                    minLength={6}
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
              <label className="remember-option">
                <input type="checkbox" required />
                <span>
                  I agree to the Terms of Service and Privacy Policy.
                </span>
              </label>
            )}

            {/* MESSAGE */}

            {message && (
              <div className="auth-message" role="status">
                {message}
              </div>
            )}

            {/* SUBMIT BUTTON */}

            <button type="submit" className="auth-submit">

              {isRegister ? "Create Account" : "Sign In"}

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

      </section>

    </div>
  );
}

export default Login;
