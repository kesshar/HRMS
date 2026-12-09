import { useEffect } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import Home from "./pages/Home";
import RegisterOrganization from "./pages/RegisterOrganization";
import AdminLogin from "./pages/AdminLogin";
import EmployeeLogin from "./pages/EmployeeLogin";
import Dashboard from "./pages/Dashboard";
import { AdminLayout, EmployeeLayout } from "./components/Layout";
import Employees from "./pages/Employees";
import EditEmployee from "./pages/EditEmployee";
import AddEmployee from "./pages/AddEmployee";
import EmployeeDashboard from "./pages/EmployeeDashboard";
import Tasks from "./pages/Tasks";
import AssignTask from "./pages/AssignTask";
import EmployeeProfile from "./pages/EmployeeProfile";
import ProtectedRoute from "./components/ProtectedRoute";
import Features from "./pages/Features";
import Solutions from "./pages/Solution";
import Pricing from "./pages/Pricing";
import Resources from "./pages/Resources";
import Chat from "./pages/Chat";
import Reports from "./pages/Reports";
import Leaderboard from "./pages/Leaderboard";
import Meetings from "./pages/Meetings";
import MeetingRoom from "./pages/MeetingRoom";
import QRAttendance from "./pages/QRAttendance";
import TeamProgress from "./pages/TeamProgress";
import EmployeeGroups from "./pages/EmployeeGroups";
import AdminLeaves from "./pages/AdminLeaves";
import EmployeeLeaves from "./pages/EmployeeLeaves";
import AdminPayroll from "./pages/AdminPayroll";
import EmployeePayroll from "./pages/EmployeePayroll";
import Attendance from "./pages/Attendance";

const BASE_TITLE = "Zenith HR | HR Management Platform";

const ROUTE_TITLES = {
  "/": BASE_TITLE,
  "/features": `Platform — ${BASE_TITLE}`,
  "/solutions": `Solutions — ${BASE_TITLE}`,
  "/pricing": `Pricing — ${BASE_TITLE}`,
  "/resources": `Engineering Notes — ${BASE_TITLE}`,
  "/register-org": `Register Organization — ${BASE_TITLE}`,
  "/admin-login": `Admin Sign In — ${BASE_TITLE}`,
  "/employee-login": `Employee Sign In — ${BASE_TITLE}`,
  "/admin/dashboard": `Admin Dashboard — ${BASE_TITLE}`,
  "/admin/employees": `Employees — ${BASE_TITLE}`,
  "/admin/add-employee": `Add Employee — ${BASE_TITLE}`,
  "/admin/tasks": `Tasks — ${BASE_TITLE}`,
  "/admin/assign-task": `Assign Task — ${BASE_TITLE}`,
  "/admin/team-progress": `Team Progress — ${BASE_TITLE}`,
  "/admin/chat": `Team Chat — ${BASE_TITLE}`,
  "/admin/reports": `Reports — ${BASE_TITLE}`,
  "/admin/attendance": `Attendance Log — ${BASE_TITLE}`,
  "/admin/qr-attendance": `Attendance Window — ${BASE_TITLE}`,
  "/admin/leaderboard": `Leaderboard — ${BASE_TITLE}`,
  "/admin/meetings": `Meetings — ${BASE_TITLE}`,
  "/admin/leaves": `Leave Manager — ${BASE_TITLE}`,
  "/admin/payroll": `Payroll Management — ${BASE_TITLE}`,
  "/employee/dashboard": `Employee Dashboard — ${BASE_TITLE}`,
  "/employee/leaderboard": `Leaderboard — ${BASE_TITLE}`,
  "/employee/profile": `My Profile — ${BASE_TITLE}`,
  "/employee/groups": `Group Projects — ${BASE_TITLE}`,
  "/employee/chat": `Team Chat — ${BASE_TITLE}`,
  "/employee/report-abuse": `Report Issue — ${BASE_TITLE}`,
  "/employee/qr-attendance": `Attendance — ${BASE_TITLE}`,
  "/employee/meetings": `Meetings — ${BASE_TITLE}`,
  "/employee/leaves": `My Leaves — ${BASE_TITLE}`,
  "/employee/payroll": `Payslips — ${BASE_TITLE}`,
};

function DocumentTitleManager() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (ROUTE_TITLES[pathname]) {
      document.title = ROUTE_TITLES[pathname];
    } else if (pathname.startsWith("/admin/edit-employee/")) {
      document.title = `Edit Employee — ${BASE_TITLE}`;
    } else if (pathname.includes("/meeting-room/")) {
      document.title = `Meeting Room — ${BASE_TITLE}`;
    } else {
      document.title = BASE_TITLE;
    }
  }, [pathname]);

  return null;
}

function App() {
  const userRole = localStorage.getItem("userRole")?.toLowerCase() || "";

  return (
    <>
      <DocumentTitleManager />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/register-org" element={<RegisterOrganization />} />
        <Route path="/admin-login" element={<AdminLogin />} />
        <Route path="/employee-login" element={<EmployeeLogin />} />

        {/* Public Information Pages */}
        <Route path="/features" element={<Features />} />
        <Route path="/solutions" element={<Solutions />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/resources" element={<Resources />} />

        {/* Compatibility Redirects */}
        <Route
          path="/dashboard"
          element={
            <Navigate
              to={userRole === "admin" || userRole === "hr" ? "/admin/dashboard" : "/employee/dashboard"}
              replace
            />
          }
        />
        <Route path="/employee-dashboard" element={<Navigate to="/employee/dashboard" replace />} />
        <Route
          path="/reports"
          element={
            <Navigate
              to={userRole === "admin" || userRole === "hr" ? "/admin/reports" : "/employee/report-abuse"}
              replace
            />
          }
        />
        <Route path="/employees" element={<Navigate to="/admin/employees" replace />} />
        <Route path="/tasks" element={<Navigate to="/admin/tasks" replace />} />

        {/* Meeting Rooms */}
        <Route
          path="/admin/meeting-room/:meetingId"
          element={<ProtectedRoute role="admin"><MeetingRoom /></ProtectedRoute>}
        />
        <Route
          path="/employee/meeting-room/:meetingId"
          element={<ProtectedRoute role="employee"><MeetingRoom /></ProtectedRoute>}
        />

        {/* Admin Routes */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute role="admin">
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="employees" element={<Employees />} />
          <Route path="edit-employee/:id" element={<EditEmployee />} />
          <Route path="add-employee" element={<AddEmployee />} />
          <Route path="tasks" element={<Tasks />} />
          <Route path="assign-task" element={<AssignTask />} />
          <Route path="team-progress" element={<TeamProgress />} />
          <Route path="chat" element={<Chat />} />
          <Route path="reports" element={<Reports />} />
          <Route path="attendance" element={<Attendance />} />
          <Route path="qr-attendance" element={<QRAttendance />} />
          <Route path="leaderboard" element={<Leaderboard />} />
          <Route path="meetings" element={<Meetings />} />
          <Route path="leaves" element={<AdminLeaves />} />
          <Route path="payroll" element={<AdminPayroll />} />
        </Route>

        {/* Employee Routes */}
        <Route
          path="/employee"
          element={
            <ProtectedRoute role="employee">
              <EmployeeLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/employee/dashboard" replace />} />
          <Route path="dashboard" element={<EmployeeDashboard />} />
          <Route path="leaderboard" element={<Leaderboard />} />
          <Route path="profile" element={<EmployeeProfile />} />
          <Route path="groups" element={<EmployeeGroups />} />
          <Route path="chat" element={<Chat />} />
          <Route path="report-abuse" element={<Reports />} />
          <Route path="qr-attendance" element={<QRAttendance />} />
          <Route path="meetings" element={<Meetings />} />
          <Route path="leaves" element={<EmployeeLeaves />} />
          <Route path="payroll" element={<EmployeePayroll />} />
        </Route>

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default App;
