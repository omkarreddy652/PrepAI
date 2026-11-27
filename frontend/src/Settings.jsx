
import { useState } from "react";
import {
  User,
  LockKeyhole,
  Bell,
  Palette,
  ShieldCheck,
  Save,
  Camera,
  Mail,
  Phone,
  GraduationCap,
  CheckCircle2,
  Moon,
  Sun,
} from "lucide-react";

import "./Settings.css";

function Settings() {
  const [activeSection, setActiveSection] = useState("profile");
  const [darkMode, setDarkMode] = useState(false);
  const [message, setMessage] = useState("");

  const [profile, setProfile] = useState({
    name: "",
    email: "",
    college: "",
    phone: "",
    bio: "Final Year Student",
  });

  const [notifications, setNotifications] = useState({
    email: true,
    testReminders: true,
    interviewUpdates: true,
    recommendations: false,
  });

  const [password, setPassword] = useState({
    current: "",
    newPassword: "",
    confirm: "",
  });

  const sections = [
    { id: "profile", label: "My Profile", icon: User },
    { id: "account", label: "Account Settings", icon: LockKeyhole },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "appearance", label: "Appearance", icon: Palette },
    { id: "security", label: "Privacy & Security", icon: ShieldCheck },
  ];

  const updateProfile = (event) => {
    const { name, value } = event.target;

    setProfile((previous) => ({
      ...previous,
      [name]: value,
    }));

    setMessage("");
  };

  const updatePassword = (event) => {
    const { name, value } = event.target;

    setPassword((previous) => ({
      ...previous,
      [name]: value,
    }));

    setMessage("");
  };

  const toggleNotification = (key) => {
    setNotifications((previous) => ({
      ...previous,
      [key]: !previous[key],
    }));
  };

  const handleSave = (event) => {
    event.preventDefault();

    if (
      activeSection === "security" &&
      password.newPassword &&
      password.newPassword !== password.confirm
    ) {
      setMessage("New password and confirmation do not match.");
      return;
    }

    setMessage(
      "Your changes have been saved in this demo. Backend integration is pending."
    );
  };

  const renderProfile = () => (
    <>
      <div className="settings-section-heading">
        <h2>Personal Information</h2>
        <p>Update your personal details and profile information.</p>
      </div>

      <div className="settings-avatar-area">
        <div className="settings-avatar">S</div>

        <div>
          <h3>Profile Picture</h3>
          <p>Upload a photo to personalize your account.</p>
          <button type="button" className="settings-outline-btn">
            <Camera size={15} />
            Change Photo
          </button>
        </div>
      </div>

      <div className="settings-form-grid">
        <div className="settings-field">
          <label>Full Name</label>
          <input
            name="name"
            value={profile.name}
            onChange={updateProfile}
            placeholder="Enter your full name"
          />
        </div>

        <div className="settings-field">
          <label>Email Address</label>
          <div className="settings-input-icon">
            <Mail size={17} />
            <input
              type="email"
              name="email"
              value={profile.email}
              onChange={updateProfile}
              placeholder="Enter your email"
            />
          </div>
        </div>

        <div className="settings-field">
          <label>College / University</label>
          <div className="settings-input-icon">
            <GraduationCap size={17} />
            <input
              name="college"
              value={profile.college}
              onChange={updateProfile}
              placeholder="Enter your college"
            />
          </div>
        </div>

        <div className="settings-field">
          <label>Phone Number</label>
          <div className="settings-input-icon">
            <Phone size={17} />
            <input
              name="phone"
              value={profile.phone}
              onChange={updateProfile}
              placeholder="Enter your phone number"
            />
          </div>
        </div>

        <div className="settings-field settings-full-width">
          <label>About Me</label>
          <textarea
            name="bio"
            value={profile.bio}
            onChange={updateProfile}
            rows="4"
            placeholder="Write something about yourself"
          />
        </div>
      </div>
    </>
  );

  const renderAccount = () => (
    <>
      <div className="settings-section-heading">
        <h2>Account Settings</h2>
        <p>Manage your account preferences and information.</p>
      </div>

      <div className="settings-info-card">
        <div className="settings-info-icon">
          <User size={21} />
        </div>
        <div>
          <h3>Student Account</h3>
          <p>Your account type is currently set to Student.</p>
        </div>
        <span className="settings-status">Active</span>
      </div>

      <div className="settings-info-card">
        <div className="settings-info-icon">
          <Mail size={21} />
        </div>
        <div>
          <h3>Email Verification</h3>
          <p>Email verification will be available after backend integration.</p>
        </div>
        <span className="settings-status pending">Pending</span>
      </div>

      <div className="settings-section-heading settings-subheading">
        <h2>Account Preferences</h2>
        <p>Customize your account experience.</p>
      </div>

      <div className="settings-preference-row">
        <div>
          <h3>Personalized Recommendations</h3>
          <p>Receive preparation suggestions based on your activity.</p>
        </div>
        <button
          type="button"
          className={`settings-toggle ${
            notifications.recommendations ? "enabled" : ""
          }`}
          onClick={() => toggleNotification("recommendations")}
          aria-pressed={notifications.recommendations}
        >
          <span />
        </button>
      </div>
    </>
  );

  const renderNotifications = () => {
    const options = [
      {
        key: "email",
        title: "Email Notifications",
        description: "Receive important updates through email.",
      },
      {
        key: "testReminders",
        title: "Test Reminders",
        description: "Get reminders about upcoming aptitude tests.",
      },
      {
        key: "interviewUpdates",
        title: "Interview Updates",
        description: "Receive updates about your mock interview sessions.",
      },
      {
        key: "recommendations",
        title: "Learning Recommendations",
        description: "Get personalized learning and preparation suggestions.",
      },
    ];

    return (
      <>
        <div className="settings-section-heading">
          <h2>Notification Preferences</h2>
          <p>Choose which notifications you would like to receive.</p>
        </div>

        {options.map((option) => (
          <div className="settings-preference-row" key={option.key}>
            <div>
              <h3>{option.title}</h3>
              <p>{option.description}</p>
            </div>

            <button
              type="button"
              className={`settings-toggle ${
                notifications[option.key] ? "enabled" : ""
              }`}
              onClick={() => toggleNotification(option.key)}
              aria-label={`Toggle ${option.title}`}
              aria-pressed={notifications[option.key]}
            >
              <span />
            </button>
          </div>
        ))}
      </>
    );
  };

  const renderAppearance = () => (
    <>
      <div className="settings-section-heading">
        <h2>Appearance</h2>
        <p>Customize how PrepAI looks on your device.</p>
      </div>

      <div className="settings-theme-options">
        <button
          type="button"
          className={`settings-theme-card ${!darkMode ? "selected" : ""}`}
          onClick={() => setDarkMode(false)}
        >
          <div className="theme-preview light-preview">
            <Sun size={28} />
            <div />
            <div />
          </div>
          <h3>Light Mode</h3>
          <p>Clean and bright interface</p>
          {!darkMode && <CheckCircle2 size={18} />}
        </button>

        <button
          type="button"
          className={`settings-theme-card ${darkMode ? "selected" : ""}`}
          onClick={() => setDarkMode(true)}
        >
          <div className="theme-preview dark-preview">
            <Moon size={28} />
            <div />
            <div />
          </div>
          <h3>Dark Mode</h3>
          <p>Comfortable low-light appearance</p>
          {darkMode && <CheckCircle2 size={18} />}
        </button>
      </div>

      <div className="settings-note">
        <Palette size={18} />
        <p>
          Theme preference is currently a UI demonstration.
          Full application-wide theme support can be added later.
        </p>
      </div>
    </>
  );

  const renderSecurity = () => (
    <>
      <div className="settings-section-heading">
        <h2>Privacy & Security</h2>
        <p>Manage your password and account security preferences.</p>
      </div>

      <div className="settings-security-banner">
        <ShieldCheck size={25} />
        <div>
          <h3>Account Security</h3>
          <p>
            Keep your account secure by using a strong and unique password.
          </p>
        </div>
      </div>

      <div className="settings-section-heading settings-subheading">
        <h2>Change Password</h2>
        <p>Update your password regularly to protect your account.</p>
      </div>

      <div className="settings-password-fields">
        <div className="settings-field">
          <label>Current Password</label>
          <input
            type="password"
            name="current"
            value={password.current}
            onChange={updatePassword}
            placeholder="Enter current password"
          />
        </div>

        <div className="settings-field">
          <label>New Password</label>
          <input
            type="password"
            name="newPassword"
            value={password.newPassword}
            onChange={updatePassword}
            placeholder="Enter new password"
            minLength="6"
          />
        </div>

        <div className="settings-field">
          <label>Confirm New Password</label>
          <input
            type="password"
            name="confirm"
            value={password.confirm}
            onChange={updatePassword}
            placeholder="Confirm new password"
            minLength="6"
          />
        </div>
      </div>
    </>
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
    <div className={`settings-page ${darkMode ? "settings-dark" : ""}`}>
      <div className="settings-page-header">
        <div>
          <span className="settings-eyebrow">PREFERENCES</span>
          <h1>Settings</h1>
          <p>Manage your profile, account and application preferences.</p>
        </div>

        <div className="settings-header-icon">
          <Palette size={22} />
        </div>
      </div>

      <div className="settings-layout">
        <aside className="settings-sidebar">
          <h3>SETTINGS MENU</h3>

          {sections.map((section) => {
            const Icon = section.icon;

            return (
              <button
                type="button"
                key={section.id}
                className={`settings-nav-item ${
                  activeSection === section.id ? "active" : ""
                }`}
                onClick={() => {
                  setActiveSection(section.id);
                  setMessage("");
                }}
              >
                <Icon size={18} />
                <span>{section.label}</span>
              </button>
            );
          })}
        </aside>

        <main className="settings-main">
          <form onSubmit={handleSave}>
            {renderContent()}

            {message && (
              <div className="settings-message" role="status">
                {message}
              </div>
            )}

            <div className="settings-actions">
              <button
                type="button"
                className="settings-cancel-btn"
                onClick={() => setMessage("")}
              >
                Cancel
              </button>

              <button type="submit" className="settings-save-btn">
                <Save size={17} />
                Save Changes
              </button>
            </div>
          </form>
        </main>
      </div>
    </div>
  );
}

export default Settings;
