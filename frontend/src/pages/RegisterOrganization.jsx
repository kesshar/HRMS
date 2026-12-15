import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import API from "../services/api";
import BrandMark from "../components/BrandMark";

export default function RegisterOrganization() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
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
    if (error) setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      await API.post("/org/register", form);
      navigate("/admin-login", {
        state: { message: "Registration successful! Please sign in." },
      });
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const nextStep = () => {
    setError("");
    setStep((s) => s + 1);
  };
  const prevStep = () => {
    setError("");
    setStep((s) => s - 1);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      <header className="bg-white border-b border-[#E2E8F0]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <BrandMark size={30} />
            <span className="text-lg font-semibold font-display text-[#0F172A]">Zenith HR</span>
          </Link>
          <Link to="/admin-login" className="text-sm font-medium text-[#1D4ED8] hover:text-[#1E40AF]">
            Admin sign in
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-2xl">
          {/* Progress Steps */}
          <div className="mb-8" aria-label="Registration steps">
            <div className="flex items-center justify-between">
              {[
                { num: 1, label: "Organization" },
                { num: 2, label: "Administrator" },
                { num: 3, label: "Review" },
              ].map((item, idx) => (
                <div key={item.num} className="flex items-center flex-1 last:flex-none">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-9 h-9 rounded-full border flex items-center justify-center text-sm font-semibold ${
                        step > item.num
                          ? "bg-[#ECFDF5] border-[#A7F3D0] text-[#047857]"
                          : step === item.num
                            ? "bg-[#1D4ED8] border-[#1D4ED8] text-white"
                            : "bg-white border-[#CBD5E1] text-[#64748B]"
                      }`}
                    >
                      {step > item.num ? "✓" : item.num}
                    </div>
                    <span
                      className={`text-sm font-medium ${
                        step >= item.num ? "text-[#0F172A]" : "text-[#64748B]"
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                  {idx < 2 && (
                    <div
                      className={`flex-1 h-px mx-3 ${
                        step > item.num ? "bg-[#047857]" : "bg-[#E2E8F0]"
                      }`}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
            <div className="px-6 sm:px-8 py-5 bg-[#F1F5F9] border-b border-[#E2E8F0]">
              <h1 className="text-xl font-semibold text-[#0F172A]">
                Create organization workspace
              </h1>
              <p className="text-sm text-[#475569] mt-1">
                Set up your company profile and primary administrator account.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="p-6 sm:p-8">
              {error && (
                <div
                  role="alert"
                  className="mb-5 bg-[#FEF2F2] border border-[#FECACA] rounded-lg p-3.5 text-sm text-[#B91C1C]"
                >
                  {error}
                </div>
              )}

              {step === 1 && (
                <div className="space-y-5">
                  <div>
                    <label htmlFor="org-name" className="z-label">
                      Organization name <span className="text-[#B91C1C]">*</span>
                    </label>
                    <input
                      id="org-name"
                      type="text"
                      name="companyName"
                      value={form.companyName}
                      onChange={handleChange}
                      placeholder="e.g., Northwind Studio"
                      className="z-input"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="org-email" className="z-label">
                      Organization email <span className="text-[#B91C1C]">*</span>
                    </label>
                    <input
                      id="org-email"
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      placeholder="contact@organization.com"
                      className="z-input"
                      required
                    />
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="org-industry" className="z-label">
                        Industry
                      </label>
                      <select
                        id="org-industry"
                        name="industry"
                        value={form.industry}
                        onChange={handleChange}
                        className="z-input"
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
                      <label htmlFor="org-size" className="z-label">
                        Team size
                      </label>
                      <select
                        id="org-size"
                        name="companySize"
                        value={form.companySize}
                        onChange={handleChange}
                        className="z-input"
                      >
                        <option value="">Select size</option>
                        <option value="1-10">1–10 employees</option>
                        <option value="11-50">11–50 employees</option>
                        <option value="51-200">51–200 employees</option>
                        <option value="201-500">201–500 employees</option>
                        <option value="501-1000">501–1000 employees</option>
                        <option value="1000+">1000+ employees</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-5">
                  <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg p-3.5 text-sm text-[#1D4ED8]">
                    This account will have administrator permissions to configure
                    employees, leave allowances, and payroll.
                  </div>

                  <div>
                    <label htmlFor="admin-name" className="z-label">
                      Administrator full name <span className="text-[#B91C1C]">*</span>
                    </label>
                    <input
                      id="admin-name"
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
                    <label htmlFor="reg-admin-email" className="z-label">
                      Administrator email <span className="text-[#B91C1C]">*</span>
                    </label>
                    <input
                      id="reg-admin-email"
                      type="email"
                      name="adminEmail"
                      value={form.adminEmail}
                      onChange={handleChange}
                      placeholder="admin@organization.com"
                      className="z-input"
                      required
                    />
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="reg-password" className="z-label">
                        Password <span className="text-[#B91C1C]">*</span>
                      </label>
                      <input
                        id="reg-password"
                        type="password"
                        name="password"
                        value={form.password}
                        onChange={handleChange}
                        placeholder="Minimum 8 characters"
                        className="z-input"
                        required
                      />
                    </div>

                    <div>
                      <label htmlFor="reg-confirm-password" className="z-label">
                        Confirm password <span className="text-[#B91C1C]">*</span>
                      </label>
                      <input
                        id="reg-confirm-password"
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
                  <h2 className="text-base font-semibold text-[#0F172A]">
                    Review workspace details
                  </h2>

                  <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-5 space-y-4 text-sm">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-[#475569]">Organization</p>
                        <p className="font-medium text-[#0F172A] mt-0.5">{form.companyName || "—"}</p>
                      </div>
                      <div>
                        <p className="text-xs text-[#475569]">Industry</p>
                        <p className="font-medium text-[#0F172A] capitalize mt-0.5">{form.industry || "—"}</p>
                      </div>
                      <div>
                        <p className="text-xs text-[#475569]">Team size</p>
                        <p className="font-medium text-[#0F172A] mt-0.5">{form.companySize || "—"}</p>
                      </div>
                      <div>
                        <p className="text-xs text-[#475569]">Organization email</p>
                        <p className="font-medium text-[#0F172A] mt-0.5">{form.email || "—"}</p>
                      </div>
                    </div>

                    <div className="border-t border-[#E2E8F0] pt-4 grid sm:grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-[#475569]">Administrator</p>
                        <p className="font-medium text-[#0F172A] mt-0.5">{form.adminName || "—"}</p>
                      </div>
                      <div>
                        <p className="text-xs text-[#475569]">Administrator email</p>
                        <p className="font-medium text-[#0F172A] mt-0.5">{form.adminEmail || "—"}</p>
                      </div>
                    </div>
                  </div>

                  <label className="flex items-start gap-2.5 text-sm text-[#475569] cursor-pointer">
                    <input
                      type="checkbox"
                      name="agreeTerms"
                      checked={form.agreeTerms}
                      onChange={handleChange}
                      className="w-4 h-4 mt-0.5 rounded border-[#CBD5E1] accent-[#1D4ED8]"
                      required
                    />
                    <span>
                      I confirm these organization details are accurate and want to
                      create this Zenith HR workspace.
                    </span>
                  </label>
                </div>
              )}

              <div className="mt-8 pt-5 border-t border-[#E2E8F0] flex items-center justify-between gap-3">
                {step > 1 ? (
                  <button
                    type="button"
                    onClick={prevStep}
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
                    onClick={nextStep}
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
                    {submitting ? "Creating workspace..." : "Create workspace"}
                  </button>
                )}
              </div>

              <p className="mt-6 text-center text-sm text-[#475569]">
                Already have an organization account?{" "}
                <Link to="/admin-login" className="text-[#1D4ED8] hover:text-[#1E40AF] font-medium">
                  Sign in
                </Link>
              </p>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
