
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import AuthProvider from "./context/AuthContext.jsx";
import ThemeProvider from "./context/ThemeContext.jsx";
import AppLayout from "./components/layout/AppLayout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Login from "./Login.jsx";
import Dashboard from "./Dashboard.jsx";
import ResumeATS from "./ResumeATS.jsx";
import CodingPractice from "./CodingPractice.jsx";
import AptitudeTests from "./AptitudeTests.jsx";
import MockInterview from "./MockInterview.jsx";
import Performance from "./Performance.jsx";
import Settings from "./Settings.jsx";

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
          <Route
            path="/"
            element={<Navigate to="/login" replace />}
          />

          {/* Authentication */}
          <Route
            path="/login"
            element={<Login initialMode="login" />}
          />
          <Route
            path="/register"
            element={<Login initialMode="register" />}
          />

          {/* Protected Student Modules */}
          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/resume" element={<ResumeATS />} />
            <Route path="/coding" element={<CodingPractice />} />
            <Route path="/aptitude" element={<AptitudeTests />} />
            <Route path="/mock-interview" element={<MockInterview />} />
            <Route path="/performance" element={<Performance />} />
            <Route path="/settings" element={<Settings />} />
          </Route>

          {/* Invalid route */}
          <Route
            path="*"
            element={<Navigate to="/login" replace />}
          />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
