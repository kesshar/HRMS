import { Link } from "react-router-dom";
import PublicNav from "../components/PublicNav";
import PublicFooter from "../components/PublicFooter";

const FEATURES = [
  {
    category: "People",
    title: "Organized employee directory",
    description:
      "Maintain employee profiles, departments, roles, and skills in a searchable directory that stays current as teams evolve.",
  },
  {
    category: "Attendance",
    title: "Simple daily check-ins",
    description:
      "Support daily employee check-ins and give HR a clear view of attendance records, manual entries, and monthly summaries.",
  },
  {
    category: "Time Off",
    title: "Transparent leave management",
    description:
      "Set organization leave allowances, track remaining balances automatically, and approve or review employee requests with clear remarks.",
  },
  {
    category: "Payroll",
    title: "Monthly payroll and payslips",
    description:
      "Configure salary components, calculate monthly payouts alongside approved time off, and provide downloadable employee payslips.",
  },
  {
    category: "Execution",
    title: "Individual tasks and team projects",
    description:
      "Assign tasks with clear due dates, coordinate multi-member team projects, and track progress from start to completion.",
  },
  {
    category: "Support",
    title: "Team messaging and confidential reporting",
    description:
      "Connect employees and HR in direct or group conversations, and offer a confidential channel for raising workplace concerns.",
  },
];

export default function Features() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#1E293B] flex flex-col">
      <PublicNav />

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-14 lg:py-20">
        <div className="max-w-2xl mb-12">
          <p className="text-sm font-medium text-[#1D4ED8] mb-2">Platform Capabilities</p>
          <h1 className="text-3xl sm:text-4xl font-semibold text-[#0F172A]">
            Practical tools for everyday HR and team coordination.
          </h1>
          <p className="mt-4 text-base text-[#475569] leading-relaxed">
            Every part of Zenith HR is built to keep workplace administration
            clear, consistent, and accessible for both HR teams and employees.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((feature) => (
            <section
              key={feature.title}
              className="bg-white border border-[#E2E8F0] rounded-lg p-6 flex flex-col justify-between"
            >
              <div>
                <span className="z-badge z-badge-info">{feature.category}</span>
                <h2 className="mt-4 text-lg font-semibold text-[#0F172A]">
                  {feature.title}
                </h2>
                <p className="mt-2 text-sm text-[#475569] leading-relaxed">
                  {feature.description}
                </p>
              </div>
            </section>
          ))}
        </div>

        <div className="mt-14 bg-white border border-[#E2E8F0] rounded-lg p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <h2 className="text-xl font-semibold text-[#0F172A]">
              Start with your own workspace
            </h2>
            <p className="mt-1 text-sm text-[#475569]">
              Create an organization account to set up departments, leave allowances, and team access.
            </p>
          </div>
          <Link to="/register-org" className="z-btn z-btn-primary flex-shrink-0">
            Create workspace
          </Link>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
