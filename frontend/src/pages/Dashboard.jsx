import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";

function Dashboard() {
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());

  const fetchStats = async () => {
    try {
      const { data } = await API.get("/dashboard/stats");
      setStats(data);
      setIsLoading(false);
    } catch (error) {
      console.error("Error fetching stats:", error);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const loadInitial = async () => {
      await fetchStats();
    };
    loadInitial();

    const timeInterval = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);

    const refreshInterval = setInterval(() => {
      fetchStats();
    }, 10000);

    return () => {
      clearInterval(timeInterval);
      clearInterval(refreshInterval);
    };
  }, []);

  if (isLoading || !stats) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-[#E2E8F0] border-t-[#1D4ED8] rounded-full animate-spin mx-auto" />
          <p className="mt-3 text-sm text-[#475569]">Loading workspace overview...</p>
        </div>
      </div>
    );
  }

  const completionRate =
    stats.totalTasks > 0
      ? Math.round((stats.completedTasks / stats.totalTasks) * 100)
      : 0;

  const pendingTasks = Math.max(0, (stats.totalTasks || 0) - (stats.completedTasks || 0));

  const formatDate = () =>
    currentTime.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A]">
            Workspace Overview
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            Current headcount, task completion, and department summary.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link to="/admin/add-employee" className="z-btn z-btn-secondary">
            Add Employee
          </Link>
          <Link to="/admin/assign-task" className="z-btn z-btn-primary">
            Assign Task
          </Link>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="z-panel p-5">
          <p className="text-xs font-medium text-[#475569]">Total Employees</p>
          <p className="text-2xl font-semibold text-[#0F172A] mt-2 tabular-nums">
            {(stats.totalEmployees || 0).toLocaleString()}
          </p>
          <p className="text-xs text-[#475569] mt-2">
            {(stats.activeEmployees ?? stats.totalEmployees ?? 0).toLocaleString()} active
          </p>
        </div>

        <div className="z-panel p-5">
          <p className="text-xs font-medium text-[#475569]">Total Tasks</p>
          <p className="text-2xl font-semibold text-[#0F172A] mt-2 tabular-nums">
            {(stats.totalTasks || 0).toLocaleString()}
          </p>
          <p className="text-xs text-[#475569] mt-2">Across all team members</p>
        </div>

        <div className="z-panel p-5">
          <p className="text-xs font-medium text-[#475569]">Completed Tasks</p>
          <p className="text-2xl font-semibold text-[#047857] mt-2 tabular-nums">
            {(stats.completedTasks || 0).toLocaleString()}
          </p>
          <p className="text-xs text-[#047857] mt-2 tabular-nums">
            {completionRate}% completion rate
          </p>
        </div>

        <div className="z-panel p-5">
          <p className="text-xs font-medium text-[#475569]">Open Tasks</p>
          <p className="text-2xl font-semibold text-[#1D4ED8] mt-2 tabular-nums">
            {pendingTasks.toLocaleString()}
          </p>
          <p className="text-xs text-[#475569] mt-2">
            {(stats.inProgressTasks || 0).toLocaleString()} in progress
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Task Progress */}
        <section className="lg:col-span-2 z-panel overflow-hidden">
          <div className="px-6 py-4 bg-[#F1F5F9] border-b border-[#E2E8F0] flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">
                Task Completion Summary
              </h2>
              <p className="text-xs text-[#475569] mt-0.5">
                Progress across assigned and active tasks
              </p>
            </div>
            <Link to="/admin/tasks" className="text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF]">
              View tasks →
            </Link>
          </div>

          <div className="p-6 space-y-6">
            <div>
              <div className="flex justify-between items-center text-sm mb-2">
                <span className="text-[#475569]">Overall completion</span>
                <span className="font-semibold text-[#0F172A] tabular-nums">{completionRate}%</span>
              </div>
              <div
                className="w-full bg-[#F1F5F9] h-2.5 rounded-full overflow-hidden border border-[#E2E8F0]"
                role="progressbar"
                aria-valuenow={completionRate}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Overall task completion"
              >
                <div
                  style={{ width: `${completionRate}%` }}
                  className="bg-[#1D4ED8] h-full rounded-full transition-all duration-300"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg">
                <p className="text-xs font-medium text-[#047857]">Completed</p>
                <p className="text-2xl font-semibold text-[#047857] mt-1 tabular-nums">
                  {stats.completedTasks}
                </p>
              </div>
              <div className="p-4 bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg">
                <p className="text-xs font-medium text-[#1D4ED8]">In Progress</p>
                <p className="text-2xl font-semibold text-[#1D4ED8] mt-1 tabular-nums">
                  {stats.inProgressTasks || 0}
                </p>
              </div>
              <div className="p-4 bg-[#FFFBEB] border border-[#FDE68A] rounded-lg">
                <p className="text-xs font-medium text-[#B45309]">Assigned</p>
                <p className="text-2xl font-semibold text-[#B45309] mt-1 tabular-nums">
                  {stats.assignedTasks ?? pendingTasks}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Departments Breakdown */}
        <section className="z-panel overflow-hidden">
          <div className="px-6 py-4 bg-[#F1F5F9] border-b border-[#E2E8F0] flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">Departments</h2>
              <p className="text-xs text-[#475569] mt-0.5 tabular-nums">
                {stats.totalEmployees} total team members
              </p>
            </div>
            <Link to="/admin/employees" className="text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF]">
              Directory →
            </Link>
          </div>

          <div className="p-6">
            {stats.departments && stats.departments.length > 0 ? (
              <div className="space-y-4">
                {stats.departments.map((dept, index) => {
                  const pct =
                    stats.totalEmployees > 0
                      ? Math.round((dept.count / stats.totalEmployees) * 100)
                      : 0;
                  return (
                    <div key={dept._id || index}>
                      <div className="flex justify-between items-center text-sm mb-1.5">
                        <span className="font-medium text-[#1E293B]">
                          {dept._id || "Unassigned"}
                        </span>
                        <span className="text-xs text-[#475569] tabular-nums">
                          {dept.count} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full bg-[#F1F5F9] h-2 rounded-full overflow-hidden">
                        <div
                          style={{ width: `${pct}%` }}
                          className="h-full bg-[#1D4ED8] rounded-full"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-[#475569] text-center py-6">
                No department records available yet.
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Quick Operational Links */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-4 text-xs text-[#475569]">
        <div className="flex flex-wrap gap-5">
          <Link to="/admin/qr-attendance" className="font-medium text-[#1D4ED8] hover:text-[#1E40AF]">
            Open Daily Check-In
          </Link>
          <Link to="/admin/leaves" className="font-medium text-[#1D4ED8] hover:text-[#1E40AF]">
            Review Leave Requests
          </Link>
          <Link to="/admin/payroll" className="font-medium text-[#1D4ED8] hover:text-[#1E40AF]">
            Run Monthly Payroll
          </Link>
          <Link to="/admin/reports" className="font-medium text-[#1D4ED8] hover:text-[#1E40AF]">
            Inspect Reports
          </Link>
        </div>
        <span className="tabular-nums">
          {formatDate()} · {currentTime.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
        </span>
      </div>
    </div>
  );
}

export default Dashboard;
