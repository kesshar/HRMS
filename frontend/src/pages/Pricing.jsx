import { Link } from "react-router-dom";
import PublicHeader from "../components/PublicHeader";
import PublicFooter from "../components/PublicFooter";

const PLANS = [
  {
    name: "Starter",
    price: "Free",
    cadence: "for small teams",
    description: "Core employee directory, task tracking, and attendance tools to get started.",
    features: [
      "Up to 10 employees",
      "Role-based Admin & Employee portals",
      "Task assignment & status tracking",
      "GPS attendance window",
    ],
    ctaLabel: "Create Free Workspace",
    ctaTo: "/register-org",
    available: true,
  },
  {
    name: "Professional",
    price: "$29",
    cadence: "/ month",
    description: "Expanded capacity with automated leave policies, payroll batches, and group reviews.",
    features: [
      "Up to 100 employees",
      "Master leave policies & balances",
      "Automated monthly payroll & PDF payslips",
      "Team chat & confidential reporting",
    ],
    ctaLabel: "Coming Soon",
    available: false,
  },
  {
    name: "Enterprise",
    price: "Custom",
    cadence: "tailored deployment",
    description: "Dedicated deployment options for larger organizations with custom operational policies.",
    features: [
      "Unlimited employee directory",
      "Custom deployment & database isolation",
      "Performance scoring & leaderboard",
      "Dedicated onboarding support",
    ],
    ctaLabel: "Coming Soon",
    available: false,
  },
];

const COMPARISON_ROWS = [
  { feature: "Multi-tenant organization workspace", starter: "Included", pro: "Included", ent: "Included" },
  { feature: "GPS-verified attendance timer", starter: "Included", pro: "Included", ent: "Included" },
  { feature: "Leave policies & balance tracking", starter: "Basic", pro: "Full", ent: "Full" },
  { feature: "Automated LWP payroll & PDF payslips", starter: "—", pro: "Included", ent: "Included" },
  { feature: "Group projects & proof review", starter: "Included", pro: "Included", ent: "Included" },
  { feature: "Whistleblower incident reporting", starter: "Included", pro: "Included", ent: "Included" },
];

export default function Pricing() {
  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#14191F]">
      <PublicHeader />

      <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="max-w-2xl border-b border-[#E2E3DE] pb-8">
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-[#0F4C45]">
            Pricing
          </p>
          <h1 className="font-heading mt-2 text-3xl font-semibold text-[#14191F] sm:text-4xl">
            Straightforward workspace plans.
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#4A5562]">
            Start on the free Starter workspace immediately—no credit card required. Paid tiers are planned for larger workforce capacities.
          </p>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className={`z-panel flex flex-col p-6 ${
                plan.available ? "border-[#0F4C45]" : ""
              }`}
            >
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-lg font-semibold text-[#14191F]">
                  {plan.name}
                </h2>
                {plan.available && (
                  <span className="z-badge z-badge-brand">Available Now</span>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                <span className="font-heading text-3xl font-semibold tabular-nums text-[#14191F]">
                  {plan.price}
                </span>
                <span className="text-sm text-[#5D6775]">{plan.cadence}</span>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-[#4A5562]">
                {plan.description}
              </p>

              <ul className="mt-6 flex-1 space-y-2.5 border-t border-[#ECECE8] pt-5 text-sm text-[#14191F]">
                {plan.features.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0F4C45]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-6 pt-2">
                {plan.available ? (
                  <Link to={plan.ctaTo} className="z-btn z-btn-primary w-full">
                    {plan.ctaLabel}
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="z-btn z-btn-secondary w-full"
                  >
                    {plan.ctaLabel}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <section className="mt-12">
          <h2 className="font-heading mb-4 text-lg font-semibold text-[#14191F]">
            Capability Breakdown
          </h2>
          <div className="z-panel overflow-hidden">
            <div className="z-table-wrap">
              <table className="z-table">
                <thead>
                  <tr>
                    <th>Capability</th>
                    <th>Starter</th>
                    <th>Professional</th>
                    <th>Enterprise</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.feature}>
                      <td className="font-medium text-[#14191F]">{row.feature}</td>
                      <td className="text-[#4A5562]">{row.starter}</td>
                      <td className="text-[#4A5562]">{row.pro}</td>
                      <td className="text-[#4A5562]">{row.ent}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
