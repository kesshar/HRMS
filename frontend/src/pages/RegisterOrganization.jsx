import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import API from "../services/api";
import BrandMark from "../components/BrandMark";

const STEPS = [
  { num: 1, label: "Organization", shortLabel: "Org" },
  { num: 2, label: "Admin Account", shortLabel: "Admin" },
  { num: 3, label: "Review", shortLabel: "Review" },
];

export default function RegisterOrganization() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [form, setForm] = useState({
    companyName: "",
    email: "",
    industry: "",
    companySize: "",
    adminName: "",
    adminEmail: "",
    password: "",
    confirmPassword: "",
    agreeTerms: false,
  });

  const handleChange = (e) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm({ ...form, [e.target.name]: value });
    if (errorMsg) setErrorMsg("");
  };

  const handleNext = () => {
    if (step === 1 && (!form.companyName.trim() || !form.email.trim())) {
      setErrorMsg("Company name and company email are required.");
      return;
    }
    if (step === 2) {
      if (!form.adminName.trim() || !form.adminEmail.trim() || !form.password) {
        setErrorMsg("Administrator name, email, and password are required.");
        return;
      }
      if (form.password !== form.confirmPassword) {
        setErrorMsg("Passwords do not match.");
        return;
      }
    }
    setErrorMsg("");
    setStep((s) => s + 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (form.password !== form.confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    try {
      setSubmitting(true);
      setErrorMsg("");
      await API.post("/org/register", form);
      navigate("/admin-login", {
        state: { message: "Registration successful! Please login." },
      });
    } catch (error) {
      setErrorMsg(error.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#14191F]">
      <header className="border-b border-[#E2E3DE] bg-white">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="inline-flex items-center gap-2.5 text-[#14191F] no-underline">
            <BrandMark size={28} />
            <span className="font-heading text-base font-semibold">Zenith HR</span>
          </Link>
          <Link to="/admin-login" className="text-sm font-medium text-[#0F4C45] hover:underline">
            Already registered? Sign in
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-12">
        {/* Step Indicator */}
        <ol className="mb-8 grid grid-cols-3 gap-3" aria-label="Registration steps">
          {STEPS.map((item) => {
            const active = step === item.num;
            const completed = step > item.num;
            return (
              <li
                key={item.num}
                className={`flex items-center gap-2.5 rounded-md border px-3 py-2.5 text-sm ${
                  active
                    ? "border-[#0F4C45] bg-white font-medium text-[#14191F]"
                    : completed
                    ? "border-[#B4DFCA] bg-[#ECF7F1] text-[#0F5E3C]"
                    : "border-[#E2E3DE] bg-[#F1F1EE] text-[#5D6775]"
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                    active
                      ? "bg-[#0F4C45] text-white"
                      : completed
                      ? "bg-[#0F5E3C] text-white"
                      : "bg-[#E2E3DE] text-[#4A5562]"
                  }`}
                >
                  {completed ? "✓" : item.num}
                </span>
                <span className="sm:hidden">{item.shortLabel}</span>
                <span className="hidden truncate sm:inline">{item.label}</span>
              </li>
            );
          })}
        </ol>

        <div className="z-panel overflow-hidden">
          <div className="border-b border-[#E2E3DE] bg-[#F1F1EE] px-6 py-5 sm:px-8">
            <h1 className="font-heading text-xl font-semibold text-[#14191F]">
              Register organization workspace
            </h1>
            <p className="mt-1 text-sm text-[#4A5562]">
              Set up your isolated tenant directory and primary administrator credentials.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="p-6 sm:p-8">
            {errorMsg && (
              <div
                role="alert"
                className="mb-5 rounded-md border border-[#F8C4C4] bg-[#FEF2F2] px-3.5 py-2.5 text-sm text-[#991B1B]"
              >
                {errorMsg}
              </div>
            )}

            {step === 1 && (
              <div className="space-y-4">
                <div>
                  <label htmlFor="companyName" className="z-label">
                    Company Name <span className="text-[#991B1B]">*</span>
                  </label>
                  <input
                    id="companyName"
                    type="text"
                    name="companyName"
                    value={form.companyName}
                    onChange={handleChange}
                    placeholder="e.g., Northstar Logistics Pvt. Ltd."
                    className="z-input"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="companyEmail" className="z-label">
                    Organization Email <span className="text-[#991B1B]">*</span>
                  </label>
                  <input
                    id="companyEmail"
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="operations@company.com"
                    className="z-input"
                    required
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="industry" className="z-label">
                      Industry
                    </label>
                    <select
                      id="industry"
                      name="industry"
                      value={form.industry}
                      onChange={handleChange}
                      className="z-select"
                    >
                      <option value="">Select industry</option>
                      <option value="technology">Technology</option>
                      <option value="healthcare">Healthcare</option>
                      <option value="finance">Finance</option>
                      <option value="education">Education</option>
                      <option value="retail">Retail</option>
                      <option value="manufacturing">Manufacturing</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="companySize" className="z-label">
                      Company Size
                    </label>
                    <select
                      id="companySize"
                      name="companySize"
                      value={form.companySize}
                      onChange={handleChange}
                      className="z-select"
                    >
                      <option value="">Select size</option>
                      <option value="1-10">1-10 employees</option>
                      <option value="11-50">11-50 employees</option>
                      <option value="51-200">51-200 employees</option>
                      <option value="201-500">201-500 employees</option>
                      <option value="501-1000">501-1000 employees</option>
                      <option value="1000+">1000+ employees</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <div className="rounded-md border border-[#B9DAD4] bg-[#EAF3F1] px-4 py-3 text-sm text-[#0F4C45]">
                  This account becomes the primary workspace administrator with full directory and payroll permissions.
                </div>

                <div>
                  <label htmlFor="adminName" className="z-label">
                    Administrator Full Name <span className="text-[#991B1B]">*</span>
                  </label>
                  <input
                    id="adminName"
                    type="text"
                    name="adminName"
                    value={form.adminName}
                    onChange={handleChange}
                    placeholder="Full name"
                    className="z-input"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="adminEmail" className="z-label">
                    Administrator Email <span className="text-[#991B1B]">*</span>
                  </label>
                  <input
                    id="adminEmail"
                    type="email"
                    name="adminEmail"
                    value={form.adminEmail}
                    onChange={handleChange}
                    placeholder="admin@company.com"
                    className="z-input"
                    required
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="password" className="z-label">
                      Password <span className="text-[#991B1B]">*</span>
                    </label>
                    <input
                      id="password"
                      type="password"
                      name="password"
                      value={form.password}
                      onChange={handleChange}
                      placeholder="Create a strong password"
                      className="z-input"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="confirmPassword" className="z-label">
                      Confirm Password <span className="text-[#991B1B]">*</span>
                    </label>
                    <input
                      id="confirmPassword"
                      type="password"
                      name="confirmPassword"
                      value={form.confirmPassword}
                      onChange={handleChange}
                      placeholder="Re-enter password"
                      className="z-input"
                      required
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <h2 className="font-heading text-base font-semibold text-[#14191F]">
                  Confirm Workspace Summary
                </h2>

                <dl className="grid grid-cols-1 gap-4 rounded-md border border-[#E2E3DE] bg-[#F7F7F5] p-5 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">
                      Organization
                    </dt>
                    <dd className="mt-1 text-sm font-medium text-[#14191F]">
                      {form.companyName || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">
                      Organization Email
                    </dt>
                    <dd className="mt-1 text-sm font-medium text-[#14191F]">
                      {form.email || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">
                      Industry
                    </dt>
                    <dd className="mt-1 text-sm font-medium capitalize text-[#14191F]">
                      {form.industry || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">
                      Team Size
                    </dt>
                    <dd className="mt-1 text-sm font-medium text-[#14191F]">
                      {form.companySize || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">
                      Administrator
                    </dt>
                    <dd className="mt-1 text-sm font-medium text-[#14191F]">
                      {form.adminName || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">
                      Admin Email
                    </dt>
                    <dd className="mt-1 text-sm font-medium text-[#14191F]">
                      {form.adminEmail || "—"}
                    </dd>
                  </div>
                </dl>

                <label className="flex items-start gap-2.5 text-sm text-[#4A5562]">
                  <input
                    type="checkbox"
                    name="agreeTerms"
                    checked={form.agreeTerms}
                    onChange={handleChange}
                    className="mt-0.5 h-4 w-4 rounded border-[#C9CBC4] accent-[#0F4C45]"
                    required
                  />
                  <span>
                    I confirm these organization details are accurate and ready to provision the workspace.
                  </span>
                </label>
              </div>
            )}

            <div className="mt-8 flex items-center justify-between border-t border-[#ECECE8] pt-5">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => s - 1)}
                  className="z-btn z-btn-secondary"
                >
                  Back
                </button>
              ) : (
                <span />
              )}

              {step < 3 ? (
                <button
                  type="button"
                  onClick={handleNext}
                  className="z-btn z-btn-primary"
                >
                  Continue
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!form.agreeTerms || submitting}
                  className="z-btn z-btn-primary"
                >
                  {submitting ? "Creating Workspace..." : "Create Organization"}
                </button>
              )}
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
