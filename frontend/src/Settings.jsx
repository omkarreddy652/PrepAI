import { useCallback, useEffect, useRef, useState } from "react";
import {
  User,
  LockKeyhole,
  Bell,
  Palette,
  ShieldCheck,
  Save,
  Mail,
  Phone,
  GraduationCap,
  CheckCircle2,
  Moon,
  Sun,
  BookOpen,
  Calendar,
  AlertCircle,
} from "lucide-react";

import { useAuth } from "./context/authContext.js";
import { useTheme } from "./context/themeContext.js";
import { getAcademicProfile, normalizeApiError } from "./api/profileApi.js";
import {
  EMPTY_PASSWORD_FORM,
  NOTIFICATION_CAPABILITY,
  NOTIFICATION_OPTIONS,
  createProfileSnapshot,
  saveProfileSection,
  submitPasswordChange,
} from "./utils/settings.js";
import "./Settings.css";

const SECTIONS = [
  { id: "profile", label: "My Profile", icon: User },
  { id: "account", label: "Account Settings", icon: LockKeyhole },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "security", label: "Privacy & Security", icon: ShieldCheck },
];

function Settings() {
  const { user, refreshUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const userInitial = user?.name?.trim()?.[0]?.toUpperCase() || "S";
  const [activeSection, setActiveSection] = useState("profile");

  const initialSnapshot = createProfileSnapshot({ user });
  const [savedSnapshot, setSavedSnapshot] = useState(initialSnapshot);
  const [profileForm, setProfileForm] = useState(initialSnapshot);
  const [hasAcademicProfile, setHasAcademicProfile] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileLoadError, setProfileLoadError] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileErrors, setProfileErrors] = useState({});
  const [profileFeedback, setProfileFeedback] = useState(null);

  const [passwordForm, setPasswordForm] = useState({ ...EMPTY_PASSWORD_FORM });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordFeedback, setPasswordFeedback] = useState(null);

  const profileSaveLockRef = useRef(false);
  const passwordSaveLockRef = useRef(false);
  const loadedAccountKeyRef = useRef(null);

  const accountKey = `${user?.userId ?? ""}::${user?.email ?? ""}`;

  const loadProfileData = useCallback(async () => {
    setProfileLoading(true);
    setProfileLoadError("");

    try {
      const result = await getAcademicProfile();
      const snapshot = createProfileSnapshot({
        user,
        academicProfile: result.profile,
      });
      setHasAcademicProfile(result.exists);
      setSavedSnapshot(snapshot);
      setProfileForm(snapshot);
      setProfileErrors({});
    } catch (error) {
      const normalized = normalizeApiError(error);
      const fallbackSnapshot = createProfileSnapshot({ user });
      setSavedSnapshot(fallbackSnapshot);
      setProfileForm(fallbackSnapshot);
      setProfileLoadError(
        normalized.message || "Unable to load your academic profile right now."
      );
    } finally {
      setProfileLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user?.email) {
      return;
    }

    if (loadedAccountKeyRef.current !== accountKey) {
      loadedAccountKeyRef.current = accountKey;
      setProfileFeedback(null);
      loadProfileData();
    } else {
      // Keep savedSnapshot name/email synchronized after refreshUser().
      setSavedSnapshot((previous) => ({
        ...previous,
        name: typeof user?.name === "string" ? user.name : previous.name,
        email: typeof user?.email === "string" ? user.email : previous.email,
      }));
    }
  }, [accountKey, loadProfileData, user?.email, user?.name]);

  const handleProfileFieldChange = (event) => {
    const { name, value } = event.target;
    if (name === "email") {
      return;
    }

    setProfileForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setProfileErrors((previous) => {
      if (!previous[name]) {
        return previous;
      }
      const next = { ...previous };
      delete next[name];
      return next;
    });
    setProfileFeedback(null);
  };

  const handlePasswordFieldChange = (event) => {
    const { name, value } = event.target;

    setPasswordForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setPasswordErrors((previous) => {
      if (!previous[name]) {
        return previous;
      }
      const next = { ...previous };
      delete next[name];
      return next;
    });
    setPasswordFeedback(null);
  };

  const handleProfileSave = async (event) => {
    event.preventDefault();
    if (
      profileSaveLockRef.current ||
      profileSaving ||
      profileLoading ||
      Boolean(profileLoadError)
    ) {
      return;
    }

    profileSaveLockRef.current = true;
    setProfileSaving(true);
    setProfileFeedback(null);

    try {
      const result = await saveProfileSection({
        formValues: profileForm,
        savedSnapshot,
        hasAcademicProfile,
        refreshUser,
      });

      setHasAcademicProfile(result.hasAcademicProfile);
      setSavedSnapshot(result.updatedSnapshot);
      setProfileErrors(result.fieldErrors || {});

      if (result.ok) {
        setProfileForm(result.updatedSnapshot);
        setProfileFeedback({
          type: result.kind === "noop" ? "info" : "success",
          text: result.message,
        });
      } else {
        setProfileFeedback({
          type: "error",
          text: result.message,
        });
      }
    } finally {
      profileSaveLockRef.current = false;
      setProfileSaving(false);
    }
  };

  const handleProfileCancel = () => {
    setProfileForm({ ...savedSnapshot });
    setProfileErrors({});
    setProfileFeedback(null);
  };

  const handlePasswordSave = async (event) => {
    event.preventDefault();
    if (passwordSaveLockRef.current || passwordSaving) {
      return;
    }

    passwordSaveLockRef.current = true;
    setPasswordSaving(true);
    setPasswordFeedback(null);

    try {
      const result = await submitPasswordChange({
        passwordValues: passwordForm,
      });

      setPasswordErrors(result.fieldErrors || {});

      if (result.ok) {
        setPasswordForm(result.resetValues);
        setPasswordFeedback({
          type: "success",
          text: result.message,
        });
      } else {
        setPasswordFeedback({
          type: "error",
          text: result.message,
        });
      }
    } finally {
      passwordSaveLockRef.current = false;
      setPasswordSaving(false);
    }
  };

  const handlePasswordCancel = () => {
    setPasswordForm({ ...EMPTY_PASSWORD_FORM });
    setPasswordErrors({});
    setPasswordFeedback(null);
  };

  const renderProfile = () => (
    <form onSubmit={handleProfileSave} noValidate>
      <div className="settings-section-heading">
        <h2>Personal Information</h2>
        <p>
          Update your display name and academic profile details stored with your
          PrepAI account.
        </p>
      </div>

      <div className="settings-avatar-area">
        <div className="settings-avatar">{userInitial}</div>

        <div>
          <h3>{savedSnapshot.name || "PrepAI Student"}</h3>
          <p>{savedSnapshot.email || "Signed-in student account"}</p>
          <span className="settings-helper-text">
            Profile photo upload is not available in this version.
          </span>
        </div>
      </div>

      {profileLoading && (
        <div className="settings-message info" role="status">
          <span>Loading your profile details...</span>
        </div>
      )}

      {!profileLoading && profileLoadError && (
        <div className="settings-message error" role="alert">
          <span>{profileLoadError}</span>
          <button
            type="button"
            className="settings-retry-btn"
            onClick={loadProfileData}
          >
            Retry
          </button>
        </div>
      )}

      {!profileLoading && !profileLoadError && !hasAcademicProfile && (
        <div className="settings-message info" role="status">
          <span>
            Academic profile not created yet. Fill in your college, degree,
            branch, and graduation year below to create it.
          </span>
        </div>
      )}

      <div className="settings-form-grid">
        <div className="settings-field">
          <label htmlFor="settings-name">Full Name</label>
          <input
            id="settings-name"
            name="name"
            value={profileForm.name}
            onChange={handleProfileFieldChange}
            placeholder="Enter your full name"
            maxLength={100}
            className={profileErrors.name ? "settings-input-invalid" : ""}
            disabled={profileLoading || profileSaving}
          />
          {profileErrors.name && (
            <span className="settings-field-error" role="alert">
              {profileErrors.name}
            </span>
          )}
        </div>

        <div className="settings-field">
          <label htmlFor="settings-email">Email Address</label>
          <div className="settings-input-icon">
            <Mail size={17} />
            <input
              id="settings-email"
              type="email"
              name="email"
              value={profileForm.email}
              readOnly
              aria-readonly="true"
              placeholder="Account email"
            />
          </div>
          <span className="settings-helper-text">
            Email address is read-only for account security.
          </span>
        </div>

        <div className="settings-field">
          <label htmlFor="settings-college">College / University</label>
          <div className="settings-input-icon">
            <GraduationCap size={17} />
            <input
              id="settings-college"
              name="college"
              value={profileForm.college}
              onChange={handleProfileFieldChange}
              placeholder="Enter your college"
              maxLength={255}
              className={profileErrors.college ? "settings-input-invalid" : ""}
              disabled={profileLoading || profileSaving}
            />
          </div>
          {profileErrors.college && (
            <span className="settings-field-error" role="alert">
              {profileErrors.college}
            </span>
          )}
        </div>

        <div className="settings-field">
          <label htmlFor="settings-phone">Phone Number</label>
          <div className="settings-input-icon">
            <Phone size={17} />
            <input
              id="settings-phone"
              name="phone"
              value={profileForm.phone}
              onChange={handleProfileFieldChange}
              placeholder="Optional (10-15 digits)"
              className={profileErrors.phone ? "settings-input-invalid" : ""}
              disabled={profileLoading || profileSaving}
            />
          </div>
          {profileErrors.phone && (
            <span className="settings-field-error" role="alert">
              {profileErrors.phone}
            </span>
          )}
        </div>

        <div className="settings-field">
          <label htmlFor="settings-degree">Degree</label>
          <div className="settings-input-icon">
            <BookOpen size={17} />
            <input
              id="settings-degree"
              name="degree"
              value={profileForm.degree}
              onChange={handleProfileFieldChange}
              placeholder="e.g. B.Tech, B.E., MCA"
              maxLength={255}
              className={profileErrors.degree ? "settings-input-invalid" : ""}
              disabled={profileLoading || profileSaving}
            />
          </div>
          {profileErrors.degree && (
            <span className="settings-field-error" role="alert">
              {profileErrors.degree}
            </span>
          )}
        </div>

        <div className="settings-field">
          <label htmlFor="settings-branch">Branch / Specialization</label>
          <input
            id="settings-branch"
            name="branch"
            value={profileForm.branch}
            onChange={handleProfileFieldChange}
            placeholder="e.g. Computer Science"
            maxLength={255}
            className={profileErrors.branch ? "settings-input-invalid" : ""}
            disabled={profileLoading || profileSaving}
          />
          {profileErrors.branch && (
            <span className="settings-field-error" role="alert">
              {profileErrors.branch}
            </span>
          )}
        </div>

        <div className="settings-field">
          <label htmlFor="settings-graduationYear">Graduation Year</label>
          <div className="settings-input-icon">
            <Calendar size={17} />
            <input
              id="settings-graduationYear"
              name="graduationYear"
              type="number"
              min="2000"
              max="2100"
              value={profileForm.graduationYear}
              onChange={handleProfileFieldChange}
              placeholder="e.g. 2026"
              className={
                profileErrors.graduationYear ? "settings-input-invalid" : ""
              }
              disabled={profileLoading || profileSaving}
            />
          </div>
          {profileErrors.graduationYear && (
            <span className="settings-field-error" role="alert">
              {profileErrors.graduationYear}
            </span>
          )}
        </div>

        <div className="settings-field settings-full-width">
          <label htmlFor="settings-skills">Skills</label>
          <textarea
            id="settings-skills"
            name="skills"
            value={profileForm.skills}
            onChange={handleProfileFieldChange}
            rows="4"
            placeholder="e.g. Java, Spring Boot, React, SQL"
            maxLength={10000}
            className={profileErrors.skills ? "settings-input-invalid" : ""}
            disabled={profileLoading || profileSaving}
          />
          {profileErrors.skills && (
            <span className="settings-field-error" role="alert">
              {profileErrors.skills}
            </span>
          )}
        </div>
      </div>

      {profileFeedback && (
        <div
          className={`settings-message ${profileFeedback.type}`}
          role={profileFeedback.type === "error" ? "alert" : "status"}
        >
          <span>{profileFeedback.text}</span>
        </div>
      )}

      <div className="settings-actions">
        <button
          type="button"
          className="settings-cancel-btn"
          onClick={handleProfileCancel}
          disabled={profileLoading || profileSaving}
        >
          Cancel
        </button>

        <button
          type="submit"
          className="settings-save-btn"
          disabled={profileLoading || profileSaving || Boolean(profileLoadError)}
        >
          <Save size={17} />
          {profileSaving ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </form>
  );

  const renderAccount = () => (
    <>
      <div className="settings-section-heading">
        <h2>Account Settings</h2>
        <p>View your account status and supported account capabilities.</p>
      </div>

      <div className="settings-info-card">
        <div className="settings-info-icon">
          <User size={21} />
        </div>
        <div>
          <h3>{user?.role === "admin" ? "Admin Account" : "Student Account"}</h3>
          <p>
            Signed in as {user?.email || "authenticated user"}. Academic
            profile: {hasAcademicProfile ? "Created" : "Not created yet"}.
          </p>
        </div>
        <span className="settings-status">Active</span>
      </div>

      <div className="settings-info-card">
        <div className="settings-info-icon">
          <Mail size={21} />
        </div>
        <div>
          <h3>Email Verification</h3>
          <p>Email verification is not supported in this version.</p>
        </div>
        <span className="settings-status unsupported">Not Supported</span>
      </div>

      <div className="settings-note">
        <AlertCircle size={18} />
        <p>
          Email modification, verification workflows, and self-service account
          deletion are not implemented yet. Use Privacy & Security to update
          your password or Sign Out in the navigation bar to end your session.
        </p>
      </div>
    </>
  );

  const renderNotifications = () => (
    <>
      <div className="settings-section-heading">
        <h2>Notification Preferences</h2>
        <p>Notification delivery and persistence are planned for a future release.</p>
      </div>

      {NOTIFICATION_OPTIONS.map((option) => (
        <div className="settings-preference-row" key={option.key}>
          <div>
            <h3>{option.title}</h3>
            <p>{option.description}</p>
          </div>

          <div className="settings-preference-actions">
            <span className="settings-status unsupported">
              {NOTIFICATION_CAPABILITY.statusLabel}
            </span>
            <button
              type="button"
              className="settings-toggle"
              disabled
              aria-disabled="true"
              aria-label={`${option.title} (${NOTIFICATION_CAPABILITY.statusLabel})`}
              aria-pressed={false}
            >
              <span />
            </button>
          </div>
        </div>
      ))}

      <div className="settings-note">
        <Bell size={18} />
        <p>{NOTIFICATION_CAPABILITY.notice}</p>
      </div>
    </>
  );

  const renderAppearance = () => (
    <>
      <div className="settings-section-heading">
        <h2>Appearance</h2>
        <p>Choose Light or Dark theme across all PrepAI pages.</p>
      </div>

      <div className="settings-theme-options">
        <button
          type="button"
          className={`settings-theme-card ${theme === "light" ? "selected" : ""}`}
          onClick={() => setTheme("light")}
          aria-pressed={theme === "light"}
        >
          <div className="theme-preview light-preview">
            <Sun size={28} />
            <div />
            <div />
          </div>
          <h3>Light Mode</h3>
          <p>Clean and bright interface</p>
          {theme === "light" && <CheckCircle2 size={18} />}
        </button>

        <button
          type="button"
          className={`settings-theme-card ${theme === "dark" ? "selected" : ""}`}
          onClick={() => setTheme("dark")}
          aria-pressed={theme === "dark"}
        >
          <div className="theme-preview dark-preview">
            <Moon size={28} />
            <div />
            <div />
          </div>
          <h3>Dark Mode</h3>
          <p>Low-light slate appearance</p>
          {theme === "dark" && <CheckCircle2 size={18} />}
        </button>
      </div>

      <div className="settings-note" role="status">
        <Palette size={18} />
        <p>
          Theme changes apply immediately across PrepAI and are saved in your
          browser for future visits.
        </p>
      </div>
    </>
  );

  const renderSecurity = () => (
    <form onSubmit={handlePasswordSave} noValidate>
      <div className="settings-section-heading">
        <h2>Privacy & Security</h2>
        <p>Manage your password and account security preferences.</p>
      </div>

      <div className="settings-security-banner">
        <ShieldCheck size={25} />
        <div>
          <h3>Account Security</h3>
          <p>
            Keep your account secure by using a strong password with at least 6
            characters that differs from your current password.
          </p>
        </div>
      </div>

      <div className="settings-section-heading settings-subheading">
        <h2>Change Password</h2>
        <p>Verify your current password to set a new password.</p>
      </div>

      <div className="settings-password-fields">
        <div className="settings-field">
          <label htmlFor="settings-currentPassword">Current Password</label>
          <input
            id="settings-currentPassword"
            type="password"
            name="currentPassword"
            value={passwordForm.currentPassword}
            onChange={handlePasswordFieldChange}
            placeholder="Enter current password"
            autoComplete="current-password"
            className={
              passwordErrors.currentPassword ? "settings-input-invalid" : ""
            }
            disabled={passwordSaving}
          />
          {passwordErrors.currentPassword && (
            <span className="settings-field-error" role="alert">
              {passwordErrors.currentPassword}
            </span>
          )}
        </div>

        <div className="settings-field">
          <label htmlFor="settings-newPassword">New Password</label>
          <input
            id="settings-newPassword"
            type="password"
            name="newPassword"
            value={passwordForm.newPassword}
            onChange={handlePasswordFieldChange}
            placeholder="Enter new password (min 6 characters)"
            autoComplete="new-password"
            minLength="6"
            className={
              passwordErrors.newPassword ? "settings-input-invalid" : ""
            }
            disabled={passwordSaving}
          />
          {passwordErrors.newPassword && (
            <span className="settings-field-error" role="alert">
              {passwordErrors.newPassword}
            </span>
          )}
        </div>

        <div className="settings-field">
          <label htmlFor="settings-confirmPassword">Confirm New Password</label>
          <input
            id="settings-confirmPassword"
            type="password"
            name="confirmPassword"
            value={passwordForm.confirmPassword}
            onChange={handlePasswordFieldChange}
            placeholder="Confirm new password"
            autoComplete="new-password"
            minLength="6"
            className={
              passwordErrors.confirmPassword ? "settings-input-invalid" : ""
            }
            disabled={passwordSaving}
          />
          {passwordErrors.confirmPassword && (
            <span className="settings-field-error" role="alert">
              {passwordErrors.confirmPassword}
            </span>
          )}
        </div>
      </div>

      {passwordFeedback && (
        <div
          className={`settings-message ${passwordFeedback.type}`}
          role={passwordFeedback.type === "error" ? "alert" : "status"}
        >
          <span>{passwordFeedback.text}</span>
        </div>
      )}

      <div className="settings-actions">
        <button
          type="button"
          className="settings-cancel-btn"
          onClick={handlePasswordCancel}
          disabled={passwordSaving}
        >
          Cancel
        </button>

        <button
          type="submit"
          className="settings-save-btn"
          disabled={passwordSaving}
        >
          <Save size={17} />
          {passwordSaving ? "Updating..." : "Update Password"}
        </button>
      </div>
    </form>
  );

  const renderContent = () => {
    switch (activeSection) {
      case "profile":
        return renderProfile();
      case "account":
        return renderAccount();
      case "notifications":
        return renderNotifications();
      case "appearance":
        return renderAppearance();
      case "security":
        return renderSecurity();
      default:
        return renderProfile();
    }
  };

  return (
    <div className="settings-page">
      <div className="settings-page-header">
        <div>
          <span className="settings-eyebrow">PREFERENCES</span>
          <h1>Settings</h1>
          <p>Manage your profile, account and security settings.</p>
        </div>

        <div className="settings-header-icon">
          <User size={22} />
        </div>
      </div>

      <div className="settings-layout">
        <aside className="settings-sidebar" aria-label="Settings sections">
          <h2>SETTINGS MENU</h2>

          {SECTIONS.map((section) => {
            const Icon = section.icon;

            return (
              <button
                type="button"
                key={section.id}
                className={`settings-nav-item ${
                  activeSection === section.id ? "active" : ""
                }`}
                aria-pressed={activeSection === section.id}
                onClick={() => setActiveSection(section.id)}
              >
                <Icon size={18} />
                <span>{section.label}</span>
              </button>
            );
          })}
        </aside>

        <main className="settings-main">{renderContent()}</main>
      </div>
    </div>
  );
}

export default Settings;
