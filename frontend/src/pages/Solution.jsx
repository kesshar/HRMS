import { Link } from "react-router-dom";
import PublicNav from "../components/PublicNav";
import PublicFooter from "../components/PublicFooter";

const SOLUTIONS = [
  {
    audience: "For HR & Operations",
    heading: "Keep employee records, leave, and payroll aligned.",
    description:
      "Manage onboarding, configure annual leave allowances, review requests, and process monthly payroll from one calm administrative workspace.",
    points: [
      "Centralized employee directory and profiles",
      "Leave request review with clear balance updates",
      "Structured monthly payroll and payout tracking",
    ],
  },
  {
    audience: "For Team Leads & Managers",
    heading: "Coordinate tasks and group projects clearly.",
    description:
      "Assign responsibilities, follow daily attendance registers, and review team deliverables without chasing status updates across scattered threads.",
    points: [
      "Clear task status tracking and deadlines",
      "Shared team projects with designated leads",
      "Monthly performance overview and feedback",
    ],
  },
  {
    audience: "For Employees",
    heading: "Transparent access to your daily work life.",
    description:
      "View assigned work, mark daily attendance, check remaining leave balances, download payslips, and reach HR confidentially whenever needed.",
    points: [
      "Self-service leave requests and balance history",
      "Downloadable monthly salary statements",
      "Direct team chat and confidential concern reporting",
    ],
  },
];

export default function Solutions() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#1E293B] flex flex-col">
      <PublicNav />

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-14 lg:py-20">
        <div className="max-w-2xl mb-12">
          <p className="text-sm font-medium text-[#1D4ED8] mb-2">Who It Serves</p>
          <h1 className="text-3xl sm:text-4xl font-semibold text-[#0F172A]">
            Designed for the people who run the workplace and the people who work in it.
          </h1>
          <p className="mt-4 text-base text-[#475569] leading-relaxed">
            Zenith HR separates administrative tools from employee self-service so
            everyone sees what is relevant to their day.
          </p>
        </div>

        <div className="space-y-6">
          {SOLUTIONS.map((item) => (
            <section
              key={item.audience}
              className="bg-white border border-[#E2E8F0] rounded-lg p-6 sm:p-8 grid md:grid-cols-12 gap-6 items-start"
            >
              <div className="md:col-span-7">
                <span className="z-badge z-badge-info">{item.audience}</span>
                <h2 className="mt-3 text-xl font-semibold text-[#0F172A]">
                  {item.heading}
                </h2>
                <p className="mt-2 text-sm text-[#475569] leading-relaxed">
                  {item.description}
                </p>
              </div>
              <div className="md:col-span-5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-5">
                <p className="text-xs font-semibold text-[#0F172A] mb-3">
                  Included workflows
                </p>
                <ul className="space-y-2.5">
                  {item.points.map((point) => (
                    <li key={point} className="flex items-start gap-2.5 text-sm text-[#1E293B]">
                      <span
                        className="mt-1 w-4 h-4 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] flex items-center justify-center flex-shrink-0 text-xs font-bold"
                        aria-hidden="true"
                      >
                        ✓
                      </span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          ))}
        </div>

        <div className="mt-12 pt-8 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="font-semibold text-[#0F172A]">Ready to organize your team?</p>
            <p className="text-sm text-[#475569]">Create an organization workspace or sign in to an existing account.</p>
          </div>
          <Link to="/register-org" className="z-btn z-btn-primary">
            Create workspace
          </Link>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
