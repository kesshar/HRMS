import { Link } from "react-router-dom";
import PublicHeader from "../components/PublicHeader";
import PublicFooter from "../components/PublicFooter";

const SOLUTIONS = [
  {
    code: "01",
    audience: "Early-Stage Teams",
    title: "Replace scattered spreadsheets with one tenant-isolated directory.",
    description:
      "Move employee records, task assignments, and leave balances out of ad-hoc sheets without configuring enterprise ERP software.",
    outcomes: [
      "Three-step organization registration",
      "Immediate Admin and Employee role separation",
      "Simple task delegation and status tracking",
    ],
  },
  {
    code: "02",
    audience: "HR & Payroll Administrators",
    title: "Connect daily attendance and leave approvals directly to monthly payroll.",
    description:
      "Stop manually cross-referencing attendance sheets against unpaid leave emails before payday. Payroll calculations read directly from recorded attendance and approved LWP dates.",
    outcomes: [
      "Per-employee Basic, HRA, allowances, tax %, and PF setup",
      "Idempotent monthly batch payroll generation",
      "One-click Paid status updates and PDF payslips",
    ],
  },
  {
    code: "03",
    audience: "Hybrid & Remote Operations",
    title: "Verify check-ins, coordinate project groups, and protect employee reporting.",
    description:
      "Run timed geolocation attendance windows without physical biometric terminals, verify group project milestones via proof submissions, and provide an anonymous grievance channel.",
    outcomes: [
      "60-second check-in window with GPS coordinate capture",
      "Group leader proof uploads with HR review feedback",
      "Optional anonymous incident reports with severity levels",
    ],
  },
];

export default function Solutions() {
  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#14191F]">
      <PublicHeader />

      <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="max-w-2xl border-b border-[#E2E3DE] pb-8">
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-[#0F4C45]">
            Solutions
          </p>
          <h1 className="font-heading mt-2 text-3xl font-semibold text-[#14191F] sm:text-4xl">
            Structured workflows for every stage of team operations.
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#4A5562]">
            Whether you are formalizing HR processes for the first time or tightening payroll and attendance controls, each module works together out of the box.
          </p>
        </div>

        <div className="mt-8 space-y-5">
          {SOLUTIONS.map((item) => (
            <article
              key={item.code}
              className="z-panel grid gap-6 p-6 md:grid-cols-12 md:p-8"
            >
              <div className="md:col-span-7">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-medium text-[#0F4C45]">
                    {item.code}
                  </span>
                  <span className="z-badge z-badge-brand">{item.audience}</span>
                </div>
                <h2 className="font-heading mt-3 text-xl font-semibold text-[#14191F]">
                  {item.title}
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[#4A5562]">
                  {item.description}
                </p>
              </div>

              <div className="rounded-md border border-[#ECECE8] bg-[#F7F7F5] p-5 md:col-span-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
                  Included capabilities
                </p>
                <ul className="mt-3 space-y-2.5 text-sm text-[#14191F]">
                  {item.outcomes.map((point) => (
                    <li key={point} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0F4C45]" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-10 flex flex-col justify-between gap-4 border-t border-[#E2E3DE] pt-8 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-heading text-lg font-semibold text-[#14191F]">
              Start organizing your team workspace
            </h2>
            <p className="mt-1 text-sm text-[#4A5562]">
              Create an organization account or sign in as an administrator or employee.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/register-org" className="z-btn z-btn-primary">
              Create Workspace
            </Link>
            <Link to="/pricing" className="z-btn z-btn-secondary">
              View Plans
            </Link>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
