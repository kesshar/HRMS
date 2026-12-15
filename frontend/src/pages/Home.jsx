import { Link } from "react-router-dom";
import PublicNav from "../components/PublicNav";
import PublicFooter from "../components/PublicFooter";

const WORKFLOW_PILLARS = [
  {
    title: "Clear people directory",
    description:
      "Keep team profiles, departments, roles, and skills organized in a single shared directory without scattered spreadsheets.",
    tag: "People",
  },
  {
    title: "Simple daily check-ins",
    description:
      "Give employees a straightforward way to check in and review their attendance history while HR maintains an accurate daily register.",
    tag: "Attendance",
  },
  {
    title: "Transparent leave and pay",
    description:
      "Review leave requests with clear balances, calculate monthly payroll accurately, and share downloadable payslips in one place.",
    tag: "Leave & Pay",
  },
  {
    title: "Team coordination and support",
    description:
      "Assign individual or team tasks, communicate directly with colleagues, and provide a confidential channel for workplace concerns.",
    tag: "Collaboration",
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#1E293B] flex flex-col">
      <PublicNav />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6">
              <p className="text-sm font-medium text-[#047857] mb-3">
                Built for calm, everyday workplace operations
              </p>

              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-semibold text-[#0F172A] leading-[1.18]">
                Clear HR tools designed with respect for your entire team.
              </h1>

              <p className="mt-5 text-base sm:text-lg text-[#475569] leading-relaxed max-w-xl">
                Zenith HR brings attendance, leave requests, payroll, tasks, and
                team communication into one quiet, structured workspace for both
                HR teams and employees.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link to="/register-org" className="z-btn z-btn-primary px-5 py-2.5">
                  Create workspace
                </Link>
                <Link to="/admin-login" className="z-btn z-btn-secondary px-5 py-2.5">
                  Admin sign in
                </Link>
                <Link
                  to="/employee-login"
                  className="px-3 py-2.5 text-sm font-medium text-[#1D4ED8] hover:text-[#1E40AF] underline underline-offset-4 min-h-[40px] inline-flex items-center"
                >
                  Employee sign in
                </Link>
              </div>
            </div>

            {/* Subtle, Realistic Workspace Snapshot */}
            <div className="lg:col-span-6">
              <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
                <div className="px-5 py-3.5 bg-[#F1F5F9] border-b border-[#E2E8F0] flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#0F172A]">
                    Daily Workplace Overview
                  </span>
                  <span className="z-badge z-badge-success">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" aria-hidden="true" />
                    Attendance open
                  </span>
                </div>

                <div className="p-5 space-y-5">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
                      <p className="text-xs text-[#475569]">Team Present</p>
                      <p className="text-xl font-semibold text-[#0F172A] mt-1 tabular-nums">
                        38 / 42
                      </p>
                    </div>
                    <div className="p-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
                      <p className="text-xs text-[#475569]">Pending Leave</p>
                      <p className="text-xl font-semibold text-[#0F172A] mt-1 tabular-nums">
                        3
                      </p>
                    </div>
                    <div className="p-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
                      <p className="text-xs text-[#475569]">Open Tasks</p>
                      <p className="text-xl font-semibold text-[#0F172A] mt-1 tabular-nums">
                        14
                      </p>
                    </div>
                  </div>

                  <div className="border border-[#E2E8F0] rounded-lg overflow-hidden">
                    <div className="px-4 py-2.5 bg-[#F1F5F9] border-b border-[#E2E8F0] flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#475569]">
                        Recent Leave Requests
                      </span>
                      <span className="text-xs text-[#1D4ED8] font-medium">
                        Leave overview
                      </span>
                    </div>
                    <div className="divide-y divide-[#E2E8F0] text-sm">
                      <div className="px-4 py-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="font-medium text-[#0F172A]">Ananya Rao</p>
                          <p className="text-xs text-[#475569]">Sick Leave · 2 days</p>
                        </div>
                        <span className="z-badge z-badge-warn">Pending</span>
                      </div>
                      <div className="px-4 py-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="font-medium text-[#0F172A]">David Chen</p>
                          <p className="text-xs text-[#475569]">Casual Leave · 1 day</p>
                        </div>
                        <span className="z-badge z-badge-success">Approved</span>
                      </div>
                      <div className="px-4 py-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="font-medium text-[#0F172A]">Priya Nair</p>
                          <p className="text-xs text-[#475569]">Earned Leave · 3 days</p>
                        </div>
                        <span className="z-badge z-badge-success">Approved</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities — Restrained Structured Grid */}
        <section className="bg-white border-y border-[#E2E8F0] py-16 lg:py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="max-w-2xl mb-12">
              <h2 className="text-2xl sm:text-3xl font-semibold text-[#0F172A]">
                Everything needed for day-to-day HR work
              </h2>
              <p className="mt-3 text-[#475569] leading-relaxed">
                Designed to reduce administrative friction for HR managers while
                giving employees clear visibility into their schedules, pay, and tasks.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {WORKFLOW_PILLARS.map((item) => (
                <div
                  key={item.title}
                  className="p-6 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg flex flex-col justify-between"
                >
                  <div>
                    <span className="inline-block text-xs font-medium text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] px-2.5 py-1 rounded">
                      {item.tag}
                    </span>
                    <h3 className="mt-4 text-lg font-semibold text-[#0F172A]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#475569] leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Ethical Approach Callout */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-16">
          <div className="bg-white border border-[#E2E8F0] rounded-lg p-6 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#047857]">
                Ready when your team is
              </p>
              <h2 className="mt-2 text-2xl font-semibold text-[#0F172A]">
                Set up your organization workspace in a few minutes.
              </h2>
              <p className="mt-2 text-sm text-[#475569] leading-relaxed">
                Register your company, invite employees, and manage daily HR
                workflows from one clean workspace.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 flex-shrink-0">
              <Link to="/register-org" className="z-btn z-btn-primary">
                Create workspace
              </Link>
              <Link to="/features" className="z-btn z-btn-secondary">
                Explore features
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
