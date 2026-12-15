import { Link } from "react-router-dom";
import PublicNav from "../components/PublicNav";
import PublicFooter from "../components/PublicFooter";

const PLANS = [
  {
    name: "Starter",
    price: "Free",
    period: "For small teams getting started",
    features: [
      "Organization workspace and employee directory",
      "Daily attendance and check-in logs",
      "Task assignment and team projects",
    ],
    ctaLabel: "Create workspace",
    ctaTo: "/register-org",
    highlighted: true,
    available: true,
  },
  {
    name: "Growing Team",
    price: "$29",
    period: "per month · planned tier",
    features: [
      "Leave allowances and approval workflows",
      "Monthly payroll calculation and payslips",
      "Team messaging and confidential reporting",
    ],
    ctaLabel: "Planned",
    ctaTo: null,
    highlighted: false,
    available: false,
  },
  {
    name: "Organization",
    price: "Custom",
    period: "Tailored deployment · planned tier",
    features: [
      "Dedicated deployment guidance",
      "Custom onboarding support",
      "Priority technical assistance",
    ],
    ctaLabel: "Planned",
    ctaTo: null,
    highlighted: false,
    available: false,
  },
];

export default function Pricing() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#1E293B] flex flex-col">
      <PublicNav />

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-14 lg:py-20">
        <div className="max-w-2xl mb-12">
          <p className="text-sm font-medium text-[#1D4ED8] mb-2">Pricing</p>
          <h1 className="text-3xl sm:text-4xl font-semibold text-[#0F172A]">
            Straightforward plans with no surprises.
          </h1>
          <p className="mt-3 text-base text-[#475569]">
            Begin with a free Starter workspace today while larger organizational
            plans are prepared.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 items-stretch">
          {PLANS.map((plan) => (
            <section
              key={plan.name}
              className={`bg-white rounded-lg p-6 sm:p-8 flex flex-col justify-between border ${
                plan.highlighted ? "border-[#1D4ED8]" : "border-[#E2E8F0]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold text-[#0F172A]">{plan.name}</h2>
                  {plan.highlighted && (
                    <span className="z-badge z-badge-success">Available now</span>
                  )}
                </div>

                <p className="mt-4 text-3xl font-semibold text-[#0F172A] tabular-nums">
                  {plan.price}
                </p>
                <p className="mt-1 text-sm text-[#475569]">{plan.period}</p>

                <ul className="mt-6 space-y-3 border-t border-[#E2E8F0] pt-6">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 text-sm text-[#1E293B]">
                      <span className="text-[#047857] font-bold mt-0.5" aria-hidden="true">✓</span>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8">
                {plan.available ? (
                  <Link to={plan.ctaTo} className="z-btn z-btn-primary w-full">
                    {plan.ctaLabel}
                  </Link>
                ) : (
                  <button type="button" disabled className="z-btn w-full">
                    {plan.ctaLabel}
                  </button>
                )}
              </div>
            </section>
          ))}
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
