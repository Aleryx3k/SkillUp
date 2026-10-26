import type { ReactElement } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { getToken } from "./api";
import Layout from "./components/Layout";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Courses from "./pages/Courses";
import CoursePage from "./pages/CoursePage";
import LessonPage from "./pages/LessonPage";
import Schedule from "./pages/Schedule";
import WebinarPage from "./pages/WebinarPage";
import Certificates from "./pages/Certificates";
import Security from "./pages/Security";
import Verify from "./pages/Verify";
import Profile from "./pages/Profile";
import Grading from "./pages/Grading";
import Analytics from "./pages/Analytics";
import Notifications from "./pages/Notifications";
import Tests from "./pages/Tests";
import Rating from "./pages/Rating";
import Events from "./pages/Events";
import Admin from "./pages/Admin";
import Practice from "./pages/Practice";
import MyAssignments from "./pages/MyAssignments";
import PublicCatalog from "./pages/PublicCatalog";
import PublicCourse from "./pages/PublicCourse";
import Teachers from "./pages/Teachers";
import Contacts from "./pages/Contacts";
import UiKit from "./pages/UiKit";

function Private({ children }: { children: ReactElement }) {
  const { pathname } = useLocation();
  if (getToken()) return children;
  // Гость на главной видит лендинг; остальные адреса без входа — на страницу входа.
  return pathname === "/" ? <Landing /> : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/verify" element={<Verify />} />
      <Route path="/catalog" element={<PublicCatalog />} />
      <Route path="/catalog/:id" element={<PublicCourse />} />
      <Route path="/teachers" element={<Teachers />} />
      <Route path="/contacts" element={<Contacts />} />
      <Route path="/ui-kit" element={<UiKit />} />
      <Route
        path="/"
        element={
          <Private>
            <Layout />
          </Private>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="courses" element={<Courses />} />
        <Route path="courses/:id" element={<CoursePage />} />
        <Route path="lessons/:id" element={<LessonPage />} />
        <Route path="tests" element={<Tests />} />
        <Route path="rating" element={<Rating />} />
        <Route path="events" element={<Events />} />
        <Route path="schedule" element={<Schedule />} />
        <Route path="webinars/:id" element={<WebinarPage />} />
        <Route path="certificates" element={<Certificates />} />
        <Route path="profile" element={<Profile />} />
        <Route path="grading" element={<Grading />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="security" element={<Security />} />
        <Route path="admin" element={<Admin />} />
        <Route path="practice" element={<Practice />} />
        <Route path="assignments" element={<MyAssignments />} />
      </Route>
    </Routes>
  );
}
