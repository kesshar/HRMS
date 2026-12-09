import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";
import PageHeader from "../components/PageHeader";

function EmployeeDashboard() {
  const [tasks, setTasks] = useState([]);
  const [productivity, setProductivity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updatingTaskId, setUpdatingTaskId] = useState(null);
  const [leaveSummary, setLeaveSummary] = useState(null);
  const [myPerformance, setMyPerformance] = useState(null);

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
      const res = await API.get("/leaves/summary");
      setLeaveSummary(res.data.summary);
    } catch {
      // Leave summary optional if policy not set yet
    }
  };

  const fetchPerformance = async () => {
    try {
      const mn = new Date().getMonth() + 1;
      const yr = new Date().getFullYear();
      const res = await API.get(`/performance/my?month=${mn}&year=${yr}`);
      setMyPerformance(res.data);
    } catch {
      // Monthly performance may not be generated yet
    }
  };

  const fetchTasks = async () => {
    const res = await API.get("/tasks/my-tasks");
    setTasks(res.data || []);
  };

  const fetchProductivity = async () => {
    const res = await API.get("/tasks/productivity");
    setProductivity(res.data);
  };

  const updateStatus = async (taskId, newStatus) => {
    try {
      setUpdatingTaskId(taskId);
      await API.put(`/tasks/${taskId}/status`, { status: newStatus });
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
        return "z-badge z-badge-warning";
      default:
        return "z-badge";
    }
  };

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === "Completed").length;
  const inProgressTasks = tasks.filter((t) => t.status === "In Progress").length;
  const assignedTasks = tasks.filter((t) => t.status === "Assigned").length;

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#E2E3DE] border-t-[#0F4C45]" />
          <p className="mt-3 text-sm text-[#4A5562]">Loading your workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Employee Workspace"
        title="My Overview"
        description="Track assigned tasks, leave balances, and monthly performance metrics."
        actions={
          <>
            <Link to="/employee/qr-attendance" className="z-btn z-btn-secondary z-btn-sm">
              Mark Attendance
            </Link>
            <Link to="/employee/leaves" className="z-btn z-btn-primary z-btn-sm">
              Request Leave
            </Link>
          </>
        }
      />

      {/* Metrics Strip */}
      <div className="z-panel mb-6 grid grid-cols-2 divide-y divide-[#E2E3DE] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">
            Productivity
          </p>
          <p className="font-heading mt-2 text-2xl font-semibold tabular-nums text-[#0F4C45]">
            {productivity ? `${productivity.productivityScore}%` : "0%"}
          </p>
          <p className="mt-1 text-xs text-[#5D6775]">
            {productivity ? `${productivity.completedTasks} of ${productivity.totalTasks} tasks` : "No tasks"}
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">
            Active Tasks
          </p>
          <p className="font-heading mt-2 text-2xl font-semibold tabular-nums text-[#14191F]">
            {inProgressTasks}
          </p>
          <p className="mt-1 text-xs text-[#5D6775]">
            {assignedTasks} awaiting start
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">
            Leaves Taken
          </p>
          <p className="font-heading mt-2 text-2xl font-semibold tabular-nums text-[#14191F]">
            {leaveSummary ? leaveSummary.totalTaken : 0}
          </p>
          <p className="mt-1 text-xs text-[#5D6775]">
            {leaveSummary ? `${leaveSummary.pendingCount} pending approval` : "Up to date"}
          </p>
        </div>

        <Link
          to="/employee/leaderboard"
          className="block p-5 transition-colors hover:bg-[#F7F7F5]"
        >
          <p className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">
            Monthly Rank
          </p>
          <p className="font-heading mt-2 text-2xl font-semibold tabular-nums text-[#14191F]">
            {myPerformance?.rank ? `#${myPerformance.rank}` : "—"}
          </p>
          <p className="mt-1 text-xs text-[#0F4C45] hover:underline">
            {myPerformance?.record?.finalScore != null
              ? `${myPerformance.record.finalScore.toFixed(0)} pts · View leaderboard →`
              : "View leaderboard →"}
          </p>
        </Link>
      </div>

      {/* Tasks Table */}
      <section className="z-panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E3DE] px-6 py-4">
          <div>
            <h2 className="font-heading text-base font-semibold text-[#14191F]">
              Assigned Tasks
            </h2>
            <p className="mt-0.5 text-xs text-[#5D6775]">
              {totalTasks} total · {completedTasks} completed · {inProgressTasks} in progress
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="z-badge z-badge-success">{completedTasks} done</span>
            <span className="z-badge z-badge-info">{inProgressTasks} active</span>
          </div>
        </div>

        <div className="z-table-wrap">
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
                      <p className="font-medium text-[#14191F]">{task.title}</p>
                      {task.description && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-[#5D6775]">
                          {task.description}
                        </p>
                      )}
                    </td>
                    <td>
                      <span className={getStatusBadgeClass(task.status)}>
                        {task.status}
                      </span>
                    </td>
                    <td className="w-48">
                      <select
                        value={task.status}
                        onChange={(e) => updateStatus(task._id, e.target.value)}
                        disabled={updatingTaskId === task._id}
                        aria-label={`Update status for ${task.title}`}
                        className="z-select py-1.5 text-xs"
                      >
                        <option value="Assigned">Assigned</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Completed">Completed</option>
                      </select>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={3} className="py-12 text-center text-sm text-[#5D6775]">
                    No tasks have been assigned to you yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Secondary Links Strip */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Link
          to="/employee/payroll"
          className="z-panel flex items-center justify-between p-4 transition-colors hover:border-[#0F4C45]"
        >
          <div>
            <p className="text-sm font-semibold text-[#14191F]">Payslips</p>
            <p className="text-xs text-[#5D6775]">View salary breakdowns & PDFs</p>
          </div>
          <span className="text-sm text-[#0F4C45]">→</span>
        </Link>

        <Link
          to="/employee/chat"
          className="z-panel flex items-center justify-between p-4 transition-colors hover:border-[#0F4C45]"
        >
          <div>
            <p className="text-sm font-semibold text-[#14191F]">Team Chat</p>
            <p className="text-xs text-[#5D6775]">Message colleagues or HR</p>
          </div>
          <span className="text-sm text-[#0F4C45]">→</span>
        </Link>

        <Link
          to="/employee/report-abuse"
          className="z-panel flex items-center justify-between p-4 transition-colors hover:border-[#0F4C45]"
        >
          <div>
            <p className="text-sm font-semibold text-[#14191F]">Report an Issue</p>
            <p className="text-xs text-[#5D6775]">Confidential workplace reporting</p>
          </div>
          <span className="text-sm text-[#0F4C45]">→</span>
        </Link>
      </div>
    </div>
  );
}

export default EmployeeDashboard;
