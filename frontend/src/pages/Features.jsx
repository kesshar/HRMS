import { Link } from "react-router-dom";
import PublicHeader from "../components/PublicHeader";
import PublicFooter from "../components/PublicFooter";

const MODULES = [
  {
    code: "01",
    category: "Directory & Access",
    title: "Organization & Employee Lifecycle",
    summary:
      "Self-service organization onboarding paired with role-based JWT authentication separating Admin/HR consoles from employee portals.",
    capabilities: [
      "Add, edit, activate, or deactivate employee records",
      "Department categorization and skill tagging",
      "Profile photo upload and self-service profile view",
    ],
  },
  {
    code: "02",
    category: "Attendance",
    title: "Time-Windowed GPS Verification",
    summary:
      "HR opens a synchronized daily check-in window while employee browsers transmit live coordinates and device metadata.",
    capabilities: [
      "60-second synchronized server countdown",
      "Geolocation coordinate logging for check-in and check-out",
      "Manual entry regularization and 7-day daily register",
    ],
  },
  {
    code: "03",
    category: "Execution",
    title: "Tasks & Group Project Proof Review",
    summary:
      "Assign individual tasks with status transitions or organize cross-functional project groups with formal deliverable sign-off.",
    capabilities: [
      "Individual task queues (Assigned, In Progress, Completed)",
      "Group leader deliverable submission with URL or notes",
      "HR accept/reject review loop with written feedback",
    ],
  },
  {
    code: "04",
    category: "Leave Management",
    title: "Configurable Policies & Balances",
    summary:
      "Define organization-wide Casual, Sick, and Privilege leave allotments that backfill across all employees automatically.",
    capabilities: [
      "Master CL, SL, and PL policy configuration",
      "Employee leave requests with Leave Without Pay support",
      "Automatic balance deduction and reversal on status change",
    ],
  },
  {
    code: "05",
    category: "Compensation",
    title: "Attendance-Linked Payroll & PDF Payslips",
    summary:
      "Configure per-employee salary structures and run monthly payroll batches incorporating approved unpaid leave deductions.",
    capabilities: [
      "Basic, HRA, allowances, tax %, and PF configuration",
      "Pro-rata LWP deduction calculated from working days",
      "Pending-to-Paid tracking and client-side PDF export",
    ],
  },
  {
    code: "06",
    category: "Communication & Governance",
    title: "Real-Time Chat, Leaderboard & Reporting",
    summary:
      "Direct and group Socket.IO messaging alongside monthly performance scoring and confidential workplace incident reporting.",
    capabilities: [
      "1-on-1, group, and HR support chat channels",
      "Monthly performance scoring across attendance, tasks, and leaves",
      "Anonymous or named incident reports with severity tiers",
    ],
  },
];

export default function Features() {
  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#14191F]">
      <PublicHeader />

      <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="max-w-2xl border-b border-[#E2E3DE] pb-8">
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-[#0F4C45]">
            Platform Modules
          </p>
          <h1 className="font-heading mt-2 text-3xl font-semibold text-[#14191F] sm:text-4xl">
            Everything implemented in Zenith HR.
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#4A5562]">
            A clear inventory of the operational tools available to HR administrators and employees across the application.
          </p>
        </div>

        <div className="divide-y divide-[#E2E3DE] border-b border-[#E2E3DE]">
          {MODULES.map((mod) => (
            <section
              key={mod.code}
              className="grid gap-6 py-8 md:grid-cols-12 md:items-start"
            >
              <div className="md:col-span-4">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-medium text-[#0F4C45]">
                    {mod.code}
                  </span>
                  <span className="z-badge">{mod.category}</span>
                </div>
                <h2 className="font-heading mt-2.5 text-xl font-semibold text-[#14191F]">
                  {mod.title}
                </h2>
              </div>

              <div className="md:col-span-4">
                <p className="text-sm leading-relaxed text-[#4A5562]">
                  {mod.summary}
                </p>
              </div>

              <div className="md:col-span-4">
                <ul className="space-y-2 text-sm text-[#14191F]">
                  {mod.capabilities.map((cap) => (
                    <li key={cap} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0F4C45]" />
                      <span>{cap}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          ))}
        </div>

        <div className="mt-10 flex flex-col justify-between gap-4 rounded-lg border border-[#E2E3DE] bg-white p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-heading text-lg font-semibold text-[#14191F]">
              Test the workspace with your own organization
            </h2>
            <p className="mt-1 text-sm text-[#4A5562]">
              Register a company workspace and invite your first employees in minutes.
            </p>
          </div>
          <Link to="/register-org" className="z-btn z-btn-primary">
            Register Organization
          </Link>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
