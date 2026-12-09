import { useState } from "react";
import { Link } from "react-router-dom";
import PublicHeader from "../components/PublicHeader";
import PublicFooter from "../components/PublicFooter";

const ROLE_WORKFLOWS = {
  admin: {
    label: "Admin Console",
    summary: "Manage employees, open timed attendance windows, verify project deliverables, and run monthly payroll.",
    rows: [
      { module: "Employee Directory", action: "Create, update, deactivate profiles & departments", route: "/admin/employees" },
      { module: "Attendance Window", action: "Open 60-second check-in window & inspect daily register", route: "/admin/qr-attendance" },
      { module: "Tasks & Group Proof", action: "Assign individual tasks or review team leader proof", route: "/admin/team-progress" },
      { module: "Leave & Payroll", action: "Set CL/SL/PL quotas and compute LWP-linked payslips", route: "/admin/payroll" },
      { module: "Incident Reports", action: "Review confidential reports with severity & audit notes", route: "/admin/reports" },
    ],
  },
  employee: {
    label: "Employee Portal",
    summary: "Check in with GPS coordinates, track assigned tasks, request leave, and download PDF payslips.",
    rows: [
      { module: "Daily Check-In", action: "Submit geolocation check-in & check-out during live window", route: "/employee/qr-attendance" },
      { module: "Tasks & Projects", action: "Update task progress & submit group milestone proof", route: "/employee/groups" },
      { module: "Leave Balances", action: "View CL/SL/PL quotas and submit leave requests", route: "/employee/leaves" },
      { module: "Digital Payslips", action: "Inspect monthly earnings/deductions & export PDF", route: "/employee/payroll" },
      { module: "Team Chat & Reports", action: "Message colleagues in real time or file confidential reports", route: "/employee/chat" },
    ],
  },
};

const CORE_CAPABILITIES = [
  {
    index: "01",
    title: "Multi-Tenant Organization Directory",
    detail: "Each organization operates inside an isolated workspace with role-scoped access for administrators and employees.",
  },
  {
    index: "02",
    title: "Time-Windowed GPS Attendance",
    detail: "HR opens a synchronized attendance window while employee browsers record latitude, longitude, and device timestamps.",
  },
  {
    index: "03",
    title: "Leave Policies & Balance Tracking",
    detail: "Configure organization-wide Casual, Sick, and Privilege leave totals with automatic balance adjustments on approval.",
  },
  {
    index: "04",
    title: "Attendance-Linked Payroll & PDFs",
    detail: "Define Basic, HRA, allowances, tax percentage, and PF per employee, then calculate net pay against approved LWP days.",
  },
  {
    index: "05",
    title: "Task Workflows & Group Proof Review",
    detail: "Track individual deliverables alongside group projects where team leaders submit proof for administrative review.",
  },
  {
    index: "06",
    title: "Team Messaging & Confidential Reporting",
    detail: "Real-time Socket.IO chat rooms paired with a confidential incident reporting workflow supporting anonymous submissions.",
  },
];

export default function Home() {
  const [activeRole, setActiveRole] = useState("admin");
  const currentView = ROLE_WORKFLOWS[activeRole];

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#14191F]">
      <PublicHeader />

      <main>
        {/* Asymmetric Hero & Interactive Workspace Index */}
        <section className="border-b border-[#E2E3DE]">
          <div className="mx-auto grid max-w-6xl gap-12 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:items-start lg:py-20">
            <div className="min-w-0 lg:col-span-6">
              <p className="font-mono text-xs font-medium uppercase tracking-wider text-[#0F4C45]">
                Human Resource Operations
              </p>
              <h1 className="font-heading mt-3 text-3xl font-semibold leading-tight tracking-tight text-[#14191F] sm:text-4xl lg:text-[2.65rem]">
                Workforce records, attendance, and payroll in one structured system.
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#4A5562]">
                Zenith HR gives growing organizations an administrative console and an employee self-service portal built around real operational workflows—without scattered spreadsheets.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link to="/register-org" className="z-btn z-btn-primary">
                  Register Organization
                </Link>
                <Link to="/admin-login" className="z-btn z-btn-secondary">
                  Admin Sign In
                </Link>
                <Link
                  to="/employee-login"
                  className="px-2 py-2 text-sm font-medium text-[#0F4C45] hover:underline"
                >
                  Employee Portal →
                </Link>
              </div>

              <dl className="mt-10 grid grid-cols-3 gap-4 border-t border-[#E2E3DE] pt-6">
                <div>
                  <dt className="text-xs font-medium text-[#5D6775]">Architecture</dt>
                  <dd className="mt-1 text-sm font-semibold text-[#14191F]">Multi-tenant</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-[#5D6775]">Attendance</dt>
                  <dd className="mt-1 text-sm font-semibold text-[#14191F]">GPS + 60s window</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-[#5D6775]">Payslips</dt>
                  <dd className="mt-1 text-sm font-semibold text-[#14191F]">Client PDF export</dd>
                </div>
              </dl>
            </div>

            <div className="min-w-0 lg:col-span-6">
              <div className="z-panel overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E3DE] bg-[#F1F1EE] px-4 py-3">
                  <span className="font-mono text-xs font-medium text-[#4A5562]">
                    Workspace Architecture
                  </span>
                  <div className="inline-flex rounded-md border border-[#C9CBC4] bg-white p-0.5" role="tablist">
                    {Object.entries(ROLE_WORKFLOWS).map(([key, item]) => (
                      <button
                        key={key}
                        type="button"
                        role="tab"
                        aria-selected={activeRole === key}
                        onClick={() => setActiveRole(key)}
                        className={`rounded px-3 py-1 text-xs font-medium transition-colors ${
                          activeRole === key
                            ? "bg-[#0F4C45] text-white"
                            : "text-[#4A5562] hover:text-[#14191F]"
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-b border-[#ECECE8] px-4 py-3 text-sm text-[#4A5562]">
                  {currentView.summary}
                </div>

                <div className="z-table-wrap">
                  <table className="z-table">
                    <thead>
                      <tr>
                        <th>Module</th>
                        <th>Operational Capability</th>
                        <th>Route</th>
                      </tr>
                    </thead>
                    <tbody>
                      {currentView.rows.map((row) => (
                        <tr key={row.module}>
                          <td className="font-medium text-[#14191F]">{row.module}</td>
                          <td className="text-[#4A5562]">{row.action}</td>
                          <td>
                            <code className="rounded bg-[#F1F1EE] px-1.5 py-0.5 text-xs text-[#0F4C45]">
                              {row.route}
                            </code>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Structured Capability Index */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-16">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-heading text-2xl font-semibold text-[#14191F]">
                Built around core HR operations
              </h2>
              <p className="mt-1 text-sm text-[#4A5562]">
                Six integrated modules backed by role-based access control and organization-level isolation.
              </p>
            </div>
            <Link to="/features" className="text-sm font-medium text-[#0F4C45] hover:underline">
              Explore all capabilities →
            </Link>
          </div>

          <div className="grid border-t border-l border-[#E2E3DE] bg-white md:grid-cols-2 lg:grid-cols-3">
            {CORE_CAPABILITIES.map((cap) => (
              <div
                key={cap.index}
                className="border-r border-b border-[#E2E3DE] p-6"
              >
                <span className="font-mono text-xs font-medium text-[#0F4C45]">
                  {cap.index}
                </span>
                <h3 className="font-heading mt-2 text-base font-semibold text-[#14191F]">
                  {cap.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4A5562]">
                  {cap.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Bottom Workspace Entry Bar */}
        <section className="border-t border-[#E2E3DE] bg-[#F1F1EE]">
          <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center">
            <div>
              <h2 className="font-heading text-xl font-semibold text-[#14191F]">
                Ready to set up your organization workspace?
              </h2>
              <p className="mt-1 text-sm text-[#4A5562]">
                Create an organization admin account in three steps or sign into an existing workspace.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/register-org" className="z-btn z-btn-primary">
                Register Organization
              </Link>
              <Link to="/admin-login" className="z-btn z-btn-secondary">
                Sign In
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
