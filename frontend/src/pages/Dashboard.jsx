import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";
import PageHeader from "../components/PageHeader";

function Dashboard() {
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(new Date());

  const fetchStats = async () => {
    try {
      const { data } = await API.get("/dashboard/stats");
      setStats(data);
      setLastUpdated(new Date());
      setIsLoading(false);
    } catch (error) {
      console.error("Error fetching stats:", error);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const refreshTimer = setTimeout(fetchStats, 0);
    const refreshInterval = setInterval(() => {
      fetchStats();
    }, 10000);

    return () => {
      clearTimeout(refreshTimer);
      clearInterval(refreshInterval);
    };
  }, []);

  if (isLoading || !stats) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#E2E3DE] border-t-[#0F4C45]" />
          <p className="mt-3 text-sm text-[#4A5562]">Loading workspace summary...</p>
        </div>
      </div>
    );
  }

  const totalEmployees = stats.totalEmployees || 0;
  const activeEmployees = stats.activeEmployees ?? totalEmployees;
  const totalTasks = stats.totalTasks || 0;
  const completedTasks = stats.completedTasks || 0;
  const assignedTasks = stats.assignedTasks || 0;
  const inProgressTasks = stats.inProgressTasks || 0;
  const pendingTasks = Math.max(0, totalTasks - completedTasks);
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Workspace Overview"
        description="Live headcount, task completion status, and departmental breakdown."
        actions={
          <>
            <Link to="/admin/add-employee" className="z-btn z-btn-secondary z-btn-sm">
              Add Employee
            </Link>
            <Link to="/admin/assign-task" className="z-btn z-btn-primary z-btn-sm">
              Assign Task
            </Link>
          </>
        }
      />

      {/* Primary KPI Strip */}
      <div className="z-panel mb-6 grid grid-cols-2 divide-y divide-[#E2E3DE] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">
            Total Employees
          </p>
          <p className="font-heading mt-2 text-2xl font-semibold tabular-nums text-[#14191F]">
            {totalEmployees.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[#5D6775]">
            {activeEmployees} active
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">
            Total Tasks
          </p>
          <p className="font-heading mt-2 text-2xl font-semibold tabular-nums text-[#14191F]">
            {totalTasks.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[#5D6775]">
            {inProgressTasks} in progress
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">
            Completed Tasks
          </p>
          <p className="font-heading mt-2 text-2xl font-semibold tabular-nums text-[#0F5E3C]">
            {completedTasks.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[#5D6775]">
            {completionRate}% completion rate
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">
            Open Queue
          </p>
          <p className="font-heading mt-2 text-2xl font-semibold tabular-nums text-[#854D0E]">
            {pendingTasks.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[#5D6775]">
            {assignedTasks} awaiting start
          </p>
        </div>
      </div>

      {/* Main Analytics Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Task Progress Breakdown */}
        <section className="z-panel p-6 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#ECECE8] pb-4">
            <div>
              <h2 className="font-heading text-base font-semibold text-[#14191F]">
                Task Execution Breakdown
              </h2>
              <p className="mt-0.5 text-xs text-[#5D6775]">
                Distribution across Assigned, In Progress, and Completed states
              </p>
            </div>
            <Link to="/admin/tasks" className="text-xs font-medium text-[#0F4C45] hover:underline">
              View all tasks →
            </Link>
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-[#4A5562]">Overall completion</span>
              <span className="font-mono font-semibold tabular-nums text-[#14191F]">
                {completionRate}%
              </span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#ECECE8]">
              <div
                style={{ width: `${completionRate}%` }}
                className="h-full bg-[#0F4C45] transition-all duration-300"
              />
            </div>
          </div>

          <div className="mt-6 divide-y divide-[#ECECE8] rounded-md border border-[#E2E3DE]">
            <div className="flex items-center justify-between px-4 py-3 text-sm">
              <span className="flex items-center gap-2 text-[#14191F]">
                <span className="h-2 w-2 rounded-full bg-[#0F5E3C]" />
                Completed
              </span>
              <span className="font-mono font-medium tabular-nums text-[#14191F]">
                {completedTasks}
              </span>
            </div>
            <div className="flex items-center justify-between px-4 py-3 text-sm">
              <span className="flex items-center gap-2 text-[#14191F]">
                <span className="h-2 w-2 rounded-full bg-[#1E4E79]" />
                In Progress
              </span>
              <span className="font-mono font-medium tabular-nums text-[#14191F]">
                {inProgressTasks}
              </span>
            </div>
            <div className="flex items-center justify-between px-4 py-3 text-sm">
              <span className="flex items-center gap-2 text-[#14191F]">
                <span className="h-2 w-2 rounded-full bg-[#854D0E]" />
                Assigned (Not Started)
              </span>
              <span className="font-mono font-medium tabular-nums text-[#14191F]">
                {assignedTasks}
              </span>
            </div>
          </div>
        </section>

        {/* Departments Table */}
        <section className="z-panel overflow-hidden lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#E2E3DE] px-6 py-4">
            <div>
              <h2 className="font-heading text-base font-semibold text-[#14191F]">
                Department Headcount
              </h2>
              <p className="mt-0.5 text-xs text-[#5D6775]">
                {totalEmployees} total employees
              </p>
            </div>
            <Link to="/admin/employees" className="text-xs font-medium text-[#0F4C45] hover:underline">
              Directory →
            </Link>
          </div>

          {stats.departments && stats.departments.length > 0 ? (
            <div className="z-table-wrap">
              <table className="z-table">
                <thead>
                  <tr>
                    <th>Department</th>
                    <th className="text-right">Headcount</th>
                    <th className="text-right">Share</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.departments.map((dept, index) => {
                    const share =
                      totalEmployees > 0
                        ? Math.round((dept.count / totalEmployees) * 100)
                        : 0;
                    return (
                      <tr key={dept._id || index}>
                        <td className="font-medium text-[#14191F]">
                          {dept._id || "Unassigned"}
                        </td>
                        <td className="text-right font-mono tabular-nums text-[#14191F]">
                          {dept.count}
                        </td>
                        <td className="text-right font-mono tabular-nums text-[#5D6775]">
                          {share}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-8 text-center text-sm text-[#5D6775]">
              No departments recorded yet.
            </div>
          )}
        </section>
      </div>

      {/* Quick Operational Links */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E3DE] pt-4 text-xs text-[#5D6775]">
        <div className="flex flex-wrap gap-4">
          <Link to="/admin/qr-attendance" className="font-medium text-[#0F4C45] hover:underline">
            Open Attendance Window
          </Link>
          <Link to="/admin/leaves" className="font-medium text-[#0F4C45] hover:underline">
            Review Leave Requests
          </Link>
          <Link to="/admin/payroll" className="font-medium text-[#0F4C45] hover:underline">
            Run Monthly Payroll
          </Link>
          <Link to="/admin/reports" className="font-medium text-[#0F4C45] hover:underline">
            Inspect Reports
          </Link>
        </div>
        <span className="font-mono">
          Synced {lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
        </span>
      </div>
    </div>
  );
}

export default Dashboard;
