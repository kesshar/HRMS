import { Link } from "react-router-dom";
import PublicNav from "../components/PublicNav";
import PublicFooter from "../components/PublicFooter";

const GUIDES = [
  {
    topic: "Attendance",
    title: "Running fair and consistent daily check-ins",
    summary:
      "How to establish predictable check-in habits that respect employee privacy while keeping attendance records accurate for payroll.",
  },
  {
    topic: "Time Off",
    title: "Setting clear annual leave allowances",
    summary:
      "Structuring casual, sick, and earned leave policies so employees know their remaining balances before submitting time-off requests.",
  },
  {
    topic: "Payroll",
    title: "Preparing monthly salary calculations without spreadsheets",
    summary:
      "A practical checklist for verifying salary structures, attendance days, and unpaid leave before generating monthly statements.",
  },
  {
    topic: "Workplace Culture",
    title: "Providing a safe channel for workplace concerns",
    summary:
      "Why confidential reporting builds psychological safety and how HR teams can review concerns consistently and fairly.",
  },
];

export default function Resources() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#1E293B] flex flex-col">
      <PublicNav />

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-14 lg:py-20">
        <div className="mb-12">
          <p className="text-sm font-medium text-[#1D4ED8] mb-2">Workplace Guides</p>
          <h1 className="text-3xl sm:text-4xl font-semibold text-[#0F172A]">
            Practical practices for thoughtful HR teams.
          </h1>
          <p className="mt-3 text-base text-[#475569] leading-relaxed">
            Short guides on running attendance, leave, payroll, and employee
            support with clarity and fairness.
          </p>
        </div>

        <div className="space-y-4">
          {GUIDES.map((guide) => (
            <article
              key={guide.title}
              className="bg-white border border-[#E2E8F0] rounded-lg p-6"
            >
              <span className="z-badge z-badge-info">{guide.topic}</span>
              <h2 className="mt-3 text-lg font-semibold text-[#0F172A]">
                {guide.title}
              </h2>
              <p className="mt-2 text-sm text-[#475569] leading-relaxed">
                {guide.summary}
              </p>
            </article>
          ))}
        </div>

        <div className="mt-10">
          <Link to="/register-org" className="z-btn z-btn-primary">
            Create workspace
          </Link>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
