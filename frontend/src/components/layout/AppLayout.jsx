import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Brain,
  ChartNoAxesCombined,
  Code2,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic,
  Settings,
  Trophy,
  X,
} from "lucide-react";

import { useAuth } from "../../context/authContext.js";
import "./AppLayout.css";

const MAIN_MENU_ITEMS = [
  { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { label: "Resume & ATS", path: "/resume", icon: FileText },
  { label: "Coding Practice", path: "/coding", icon: Code2 },
  { label: "Aptitude Tests", path: "/aptitude", icon: Brain },
  { label: "AI Mock Interview", path: "/mock-interview", icon: Mic },
  { label: "Performance", path: "/performance", icon: ChartNoAxesCombined },
];

const PREFERENCE_ITEMS = [
  { label: "Settings", path: "/settings", icon: Settings },
];

const ROUTE_TITLES = {
  "/dashboard": "Dashboard",
  "/resume": "Resume & ATS",
  "/coding": "Coding Practice",
  "/aptitude": "Aptitude Tests",
  "/mock-interview": "AI Mock Interview",
  "/performance": "Performance",
  "/settings": "Settings",
};

function AppLayout() {
  const { user, userLoading, userError, refreshUser, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileMenuButtonRef = useRef(null);
  const mobileCloseButtonRef = useRef(null);
  const wasMobileMenuOpenRef = useRef(false);
  const location = useLocation();
  const navigate = useNavigate();

  const currentPageTitle = ROUTE_TITLES[location.pathname] || "PrepAI";
  const isDashboard = location.pathname === "/dashboard";

  useEffect(() => {
    document.title =
      currentPageTitle === "PrepAI"
        ? "PrepAI"
        : `${currentPageTitle} — PrepAI`;
  }, [currentPageTitle]);

  useEffect(() => {
    if (mobileMenuOpen) {
      wasMobileMenuOpenRef.current = true;
      mobileCloseButtonRef.current?.focus();

      const handleKeyDown = (event) => {
        if (event.key === "Escape") {
          setMobileMenuOpen(false);
        }
      };

      window.addEventListener("keydown", handleKeyDown);
      return () => {
        window.removeEventListener("keydown", handleKeyDown);
      };
    }

    if (wasMobileMenuOpenRef.current) {
      wasMobileMenuOpenRef.current = false;
      mobileMenuButtonRef.current?.focus();
    }
    return undefined;
  }, [mobileMenuOpen]);

  const displayName = user?.name?.trim()
    ? user.name.trim()
    : userLoading
      ? "Loading user..."
      : "Student";

  const displaySubtitle = user?.email?.trim()
    ? user.email.trim()
    : user?.role
      ? String(user.role).toUpperCase()
      : "Authenticated Session";

  const userInitial = user?.name?.trim()?.[0]?.toUpperCase() || "S";

  const handleLogout = () => {
    setMobileMenuOpen(false);
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="prepai-shell">
      <div
        className={`prepai-backdrop ${mobileMenuOpen ? "open" : ""}`}
        onClick={() => setMobileMenuOpen(false)}
        aria-hidden="true"
      />

      <aside
        id="prepai-primary-sidebar"
        className={`prepai-sidebar ${mobileMenuOpen ? "open" : ""}`}
        aria-label="Primary navigation"
      >
        <div className="prepai-sidebar-top-row">
          <Link
            to="/dashboard"
            className="prepai-brand"
            onClick={() => setMobileMenuOpen(false)}
          >
            <div className="prepai-brand-logo">P</div>
            <div className="prepai-brand-text">
              <h2>PrepAI</h2>
              <span>Interview Preparation</span>
            </div>
          </Link>

          <button
            ref={mobileCloseButtonRef}
            type="button"
            className="prepai-sidebar-close"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        <p className="prepai-menu-heading">MAIN MENU</p>

        <nav className="prepai-sidebar-nav">
          {MAIN_MENU_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `prepai-nav-link ${isActive ? "active" : ""}`
                }
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <p className="prepai-menu-heading prepai-preferences-heading">
          PREFERENCES
        </p>

        <nav className="prepai-sidebar-nav">
          {PREFERENCE_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `prepai-nav-link ${isActive ? "active" : ""}`
                }
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="prepai-sidebar-bottom">
          <div className="prepai-sidebar-tip">
            <div className="prepai-tip-icon">
              <Trophy size={19} />
            </div>
            <h3>Your next opportunity awaits!</h3>
            <p>Keep practicing and get ready for your dream job.</p>
          </div>

          <div className="prepai-sidebar-user">
            <div className="prepai-avatar" title={displayName}>
              {userInitial}
            </div>
            <div className="prepai-sidebar-user-meta">
              <strong>{displayName}</strong>
              <span>{displaySubtitle}</span>
            </div>
          </div>

          {userError && (
            <div className="prepai-user-error" role="status">
              <span>Profile sync issue</span>
              <button type="button" onClick={refreshUser}>
                Retry
              </button>
            </div>
          )}

          <button
            type="button"
            className="prepai-sidebar-logout"
            onClick={handleLogout}
          >
            <LogOut size={15} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="prepai-main-wrapper">
        <header className="prepai-topbar">
          <div className="prepai-topbar-left">
            <button
              ref={mobileMenuButtonRef}
              type="button"
              className="prepai-mobile-menu-btn"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              aria-controls="prepai-primary-sidebar"
            >
              <Menu size={19} />
            </button>

            <nav className="prepai-breadcrumb" aria-label="Breadcrumb">
              {isDashboard ? (
                <>
                  <span>PrepAI</span>
                  <span>/</span>
                  <strong>Dashboard</strong>
                </>
              ) : (
                <>
                  <Link to="/dashboard">Dashboard</Link>
                  <span>/</span>
                  <strong>{currentPageTitle}</strong>
                </>
              )}
            </nav>
          </div>

          <div className="prepai-topbar-right">
            <div className="prepai-user-chip" title={displayName}>
              <div className="prepai-user-chip-avatar">{userInitial}</div>
              <span className="prepai-user-chip-name">{displayName}</span>
            </div>

            <button
              type="button"
              className="prepai-topbar-logout"
              onClick={handleLogout}
            >
              <LogOut size={15} />
              <span>Logout</span>
            </button>
          </div>
        </header>

        <div className="prepai-content-outlet">
          <Outlet />
        </div>
      </div>
    </div>
  );
}

export default AppLayout;
