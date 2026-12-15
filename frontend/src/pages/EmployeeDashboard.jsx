import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";

function EmployeeDashboard() {
  const [tasks, setTasks] = useState([]);
  const [productivity, setProductivity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updatingTaskId, setUpdatingTaskId] = useState(null);
  const [leaveSummary, setLeaveSummary] = useState(null);
  const [myPerformance, setMyPerformance] = useState(null);

  const token = localStorage.getItem("employeeToken");
  const config = {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        fetchTasks(),
        fetchProductivity(),
        fetchLeaves(),
        fetchPerformance(),
      ]);
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchLeaves = async () => {
    try {
      const res = await API.get("/leaves/summary", config);
      setLeaveSummary(res.data.summary);
    } catch {
      // Optional summary when leave balances are not initialized yet
    }
  };

  const fetchPerformance = async () => {
    try {
      const mn = new Date().getMonth() + 1;
      const yr = new Date().getFullYear();
      const res = await API.get(`/performance/my?month=${mn}&year=${yr}`, config);
      setMyPerformance(res.data);
    } catch {
      // Optional when monthly performance has not been calculated yet
    }
  };

  const fetchTasks = async () => {
    const res = await API.get("/tasks/my-tasks", config);
    setTasks(res.data);
  };

  const fetchProductivity = async () => {
    const res = await API.get("/tasks/productivity", config);
    setProductivity(res.data);
  };

  const updateStatus = async (taskId, newStatus) => {
    try {
      setUpdatingTaskId(taskId);
      await API.put(`/tasks/${taskId}/status`, { status: newStatus }, config);
      await fetchDashboardData();
    } catch (error) {
      console.error("Error updating task:", error);
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case "Completed":
        return "z-badge z-badge-success";
      case "In Progress":
        return "z-badge z-badge-info";
      case "Assigned":
        return "z-badge z-badge-warn";
      default:
        return "z-badge z-badge-neutral";
    }
  };

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === "Completed").length;
  const inProgressTasks = tasks.filter((t) => t.status === "In Progress").length;
  const assignedTasks = tasks.filter((t) => t.status === "Assigned").length;

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-[#E2E8F0] border-t-[#1D4ED8] rounded-full animate-spin mx-auto" />
          <p className="mt-3 text-sm text-[#475569]">Loading your workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A]">My Workspace</h1>
          <p className="text-sm text-[#475569] mt-1">
            Review your assigned tasks, leave overview, and quick actions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/employee/qr-attendance" className="z-btn z-btn-secondary">
            Mark Attendance
          </Link>
          <Link to="/employee/leaves" className="z-btn z-btn-primary">
            Request Leave
          </Link>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {productivity && (
          <>
            <div className="z-panel p-5">
              <p className="text-xs font-medium text-[#475569]">Completion Rate</p>
              <p className="text-2xl font-semibold text-[#047857] mt-2 tabular-nums">
                {productivity.productivityScore}%
              </p>
              <p className="text-xs text-[#475569] mt-2">
                Task completion ratio
              </p>
            </div>

            <div className="z-panel p-5">
              <p className="text-xs font-medium text-[#475569]">Completed Tasks</p>
              <p className="text-2xl font-semibold text-[#0F172A] mt-2 tabular-nums">
                {productivity.completedTasks}
              </p>
              <p className="text-xs text-[#475569] mt-2 tabular-nums">
                Out of {productivity.totalTasks} assigned
              </p>
            </div>
          </>
        )}

        <div className="z-panel p-5">
          <p className="text-xs font-medium text-[#475569]">In Progress</p>
          <p className="text-2xl font-semibold text-[#1D4ED8] mt-2 tabular-nums">
            {inProgressTasks}
          </p>
          <p className="text-xs text-[#475569] mt-2">{assignedTasks} not started</p>
        </div>

        {leaveSummary ? (
          <Link to="/employee/leaves" className="z-panel p-5 hover:border-[#1D4ED8] transition-colors block">
            <p className="text-xs font-medium text-[#475569]">Leave Overview</p>
            <p className="text-2xl font-semibold text-[#0F172A] mt-2 tabular-nums">
              {leaveSummary.totalTaken} days
            </p>
            <p className="text-xs text-[#1D4ED8] mt-2 tabular-nums">
              {leaveSummary.pendingCount} pending requests →
            </p>
          </Link>
        ) : myPerformance ? (
          <Link to="/employee/leaderboard" className="z-panel p-5 hover:border-[#1D4ED8] transition-colors block">
            <p className="text-xs font-medium text-[#475569]">Monthly Score</p>
            <p className="text-2xl font-semibold text-[#0F172A] mt-2 tabular-nums">
              {myPerformance.record?.finalScore?.toFixed(0)} pts
            </p>
            <p className="text-xs text-[#047857] mt-2 tabular-nums">
              Rank #{myPerformance.rank} →
            </p>
          </Link>
        ) : (
          <Link to="/employee/qr-attendance" className="z-panel p-5 hover:border-[#1D4ED8] transition-colors block">
            <p className="text-xs font-medium text-[#475569]">Attendance</p>
            <p className="text-lg font-semibold text-[#0F172A] mt-2">Daily Check-In</p>
            <p className="text-xs text-[#1D4ED8] mt-2">Open check-in →</p>
          </Link>
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          to="/employee/payroll"
          className="z-panel p-4 hover:border-[#1D4ED8] transition-colors flex items-center justify-between gap-3"
        >
          <div>
            <h2 className="text-sm font-semibold text-[#0F172A]">Payslips</h2>
            <p className="text-xs text-[#475569] mt-0.5">Salary breakdowns &amp; PDFs</p>
          </div>
          <span className="text-sm font-medium text-[#1D4ED8]">Open →</span>
        </Link>

        <Link
          to="/employee/leaderboard"
          className="z-panel p-4 hover:border-[#1D4ED8] transition-colors flex items-center justify-between gap-3"
        >
          <div>
            <h2 className="text-sm font-semibold text-[#0F172A]">Performance</h2>
            <p className="text-xs text-[#475569] mt-0.5">
              {myPerformance?.rank ? `Current rank #${myPerformance.rank}` : "Monthly scorecard"}
            </p>
          </div>
          <span className="text-sm font-medium text-[#1D4ED8]">Open →</span>
        </Link>

        <Link
          to="/employee/chat"
          className="z-panel p-4 hover:border-[#1D4ED8] transition-colors flex items-center justify-between gap-3"
        >
          <div>
            <h2 className="text-sm font-semibold text-[#0F172A]">Team Messages</h2>
            <p className="text-xs text-[#475569] mt-0.5">Connect with peers or HR</p>
          </div>
          <span className="text-sm font-medium text-[#1D4ED8]">Open →</span>
        </Link>

        <Link
          to="/employee/report-abuse"
          className="z-panel p-4 hover:border-[#1D4ED8] transition-colors flex items-center justify-between gap-3"
        >
          <div>
            <h2 className="text-sm font-semibold text-[#0F172A]">Confidential Support</h2>
            <p className="text-xs text-[#475569] mt-0.5">Raise a workplace concern</p>
          </div>
          <span className="text-sm font-medium text-[#1D4ED8]">Open →</span>
        </Link>
      </div>

      {/* My Tasks Table */}
      <section className="z-panel overflow-hidden">
        <div className="px-6 py-4 bg-[#F1F5F9] border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">My Tasks</h2>
            <p className="text-xs text-[#475569] mt-0.5 tabular-nums">
              {totalTasks} assigned task{totalTasks !== 1 ? "s" : ""}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="z-badge z-badge-success tabular-nums">{completedTasks} completed</span>
            <span className="z-badge z-badge-info tabular-nums">{inProgressTasks} active</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="z-table">
            <thead>
              <tr>
                <th>Task</th>
                <th>Status</th>
                <th>Update Status</th>
              </tr>
            </thead>
            <tbody>
              {tasks.length > 0 ? (
                tasks.map((task) => (
                  <tr key={task._id}>
                    <td>
                      <p className="font-medium text-[#0F172A]">{task.title}</p>
                      {task.description && (
                        <p className="text-xs text-[#475569] mt-0.5 line-clamp-1">
                          {task.description}
                        </p>
                      )}
                    </td>
                    <td>
                      <span className={getStatusBadgeClass(task.status)}>
                        {task.status}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <label htmlFor={`task-status-${task._id}`} className="sr-only">
                          Update status for {task.title}
                        </label>
                        <select
                          id={`task-status-${task._id}`}
                          value={task.status}
                          onChange={(e) => updateStatus(task._id, e.target.value)}
                          disabled={updatingTaskId === task._id}
                          className="z-input max-w-[180px] py-1.5 min-h-[38px]"
                        >
                          <option value="Assigned">Assigned</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Completed">Completed</option>
                        </select>
                        {updatingTaskId === task._id && (
                          <span className="text-xs text-[#475569]">Saving...</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="3" className="text-center py-10 text-sm text-[#475569]">
                    No tasks assigned to you yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default EmployeeDashboard;
