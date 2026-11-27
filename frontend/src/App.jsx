
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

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

        {/* Student modules */}
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/resume" element={<ResumeATS />} />
        <Route path="/coding" element={<CodingPractice />} />
        <Route path="/aptitude" element={<AptitudeTests />} />
        <Route
          path="/mock-interview"
          element={<MockInterview />}
        />
        <Route
          path="/performance"
          element={<Performance />}
        />
        <Route path="/settings" element={<Settings />} />

        {/* Invalid route */}
        <Route
          path="*"
          element={<Navigate to="/login" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
