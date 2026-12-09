import { Link } from "react-router-dom";
import PublicHeader from "../components/PublicHeader";
import PublicFooter from "../components/PublicFooter";

const NOTES = [
  {
    code: "NOTE-01",
    area: "Attendance",
    title: "Synchronized 60-second attendance windows vs. static QR codes",
    summary:
      "Static QR codes are easy to photograph and forward off-site. Zenith HR pairs an HR-triggered server countdown with browser geolocation coordinates and device metadata to confirm presence.",
  },
  {
    code: "NOTE-02",
    area: "Payroll",
    title: "Linking approved Leave Without Pay directly to monthly deductions",
    summary:
      "During batch payroll generation, the backend intersects approved LWP leave ranges against the target calendar month and computes pro-rata deductions alongside tax percentages and PF.",
  },
  {
    code: "NOTE-03",
    area: "Security",
    title: "Multi-tenant organization isolation via verified JWT claims",
    summary:
      "Every query scopes records using the organizationId encoded inside the verified Bearer token rather than client-supplied request parameters, preventing cross-organization reads or updates.",
  },
  {
    code: "NOTE-04",
    area: "Governance",
    title: "Anonymous incident reporting without breaking organizational routing",
    summary:
      "When an employee submits an anonymous report, the backend omits the reporter user reference while preserving organization scope so HR can review, investigate, and record resolutions.",
  },
];

export default function Resources() {
  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#14191F]">
      <PublicHeader />

      <main className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <div className="border-b border-[#E2E3DE] pb-8">
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-[#0F4C45]">
            Engineering & Product Notes
          </p>
          <h1 className="font-heading mt-2 text-3xl font-semibold text-[#14191F] sm:text-4xl">
            How Zenith HR handles core workflows.
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#4A5562]">
            Design and implementation rationale behind attendance verification, payroll math, multi-tenancy, and workplace reporting.
          </p>
        </div>

        <div className="divide-y divide-[#E2E3DE] border-b border-[#E2E3DE]">
          {NOTES.map((note) => (
            <article key={note.code} className="py-7">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs font-medium text-[#0F4C45]">
                  {note.code}
                </span>
                <span className="z-badge">{note.area}</span>
              </div>
              <h2 className="font-heading mt-2.5 text-lg font-semibold text-[#14191F]">
                {note.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#4A5562]">
                {note.summary}
              </p>
            </article>
          ))}
        </div>

        <div className="mt-10 flex items-center justify-between gap-4">
          <p className="text-sm text-[#5D6775]">
            Want to inspect the live workspace?
          </p>
          <Link to="/register-org" className="z-btn z-btn-primary z-btn-sm">
            Register Organization
          </Link>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
