import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import API from "../services/api";
import BrandMark from "../components/BrandMark";

function EmployeeLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();

    const newErrors = {};
    if (!email) newErrors.email = "Email is required";
    if (!password) newErrors.password = "Password is required";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      setLoading(true);
      const { data } = await API.post("/employee-auth/login", {
        email,
        password,
      });

      localStorage.setItem("employeeToken", data.token);
      localStorage.setItem("userRole", data.role);
      localStorage.setItem("userId", data._id);
      navigate("/employee/dashboard");
    } catch {
      setErrors({
        general: "Invalid email or password. Please check your credentials.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      {/* Left Brand Anchor Panel */}
      <aside className="hidden lg:flex lg:w-5/12 bg-[#0F172A] text-white p-12 flex-col justify-between border-r border-[#1E293B]">
        <div>
          <Link to="/" className="inline-flex items-center gap-3">
            <BrandMark size={34} />
            <span className="text-xl font-semibold font-display text-white">Zenith HR</span>
          </Link>

          <div className="mt-16 max-w-sm">
            <p className="text-sm font-medium text-[#6EE7B7]">Employee Portal</p>
            <h1 className="mt-2 text-3xl font-semibold text-white leading-tight">
              Your daily work, leave, and pay in one place.
            </h1>
            <p className="mt-4 text-sm text-[#CBD5E1] leading-relaxed">
              Check in for the day, view tasks and team projects, request time
              off, and access your monthly payslips.
            </p>
          </div>
        </div>

        <p className="text-xs text-[#94A3B8]">
          Zenith HR · HR Management Platform
        </p>
      </aside>

      {/* Right Login Form */}
      <main className="w-full lg:w-7/12 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-lg p-6 sm:p-8">
          <div className="lg:hidden mb-6">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <BrandMark size={30} />
              <span className="text-lg font-semibold font-display text-[#0F172A]">Zenith HR</span>
            </Link>
          </div>

          <div className="mb-6">
            <h2 className="text-2xl font-semibold text-[#0F172A]">Employee sign in</h2>
            <p className="text-sm text-[#475569] mt-1">
              Use your work credentials provided by your organization.
            </p>
          </div>

          {errors.general && (
            <div
              role="alert"
              className="mb-5 bg-[#FEF2F2] border border-[#FECACA] rounded-lg p-3.5 flex items-start gap-2.5"
            >
              <svg className="w-5 h-5 text-[#B91C1C] flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-sm text-[#B91C1C]">{errors.general}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5" noValidate>
            <div>
              <label htmlFor="emp-email" className="z-label">
                Work email
              </label>
              <input
                id="emp-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors({ ...errors, email: null });
                }}
                className={`z-input ${errors.email ? "border-[#DC2626]" : ""}`}
                placeholder="you@organization.com"
              />
              {errors.email && (
                <p className="mt-1.5 text-xs text-[#B91C1C]">{errors.email}</p>
              )}
            </div>

            <div>
              <label htmlFor="emp-password" className="z-label">
                Password
              </label>
              <div className="relative">
                <input
                  id="emp-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors({ ...errors, password: null });
                  }}
                  className={`z-input pr-16 ${errors.password ? "border-[#DC2626]" : ""}`}
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 -translate-y-1/2 px-2 py-1 text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF]"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1.5 text-xs text-[#B91C1C]">{errors.password}</p>
              )}
            </div>

            <div className="flex items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-sm text-[#475569] cursor-pointer">
                <input
                  type="checkbox"
                  className="w-4 h-4 rounded border-[#CBD5E1] accent-[#1D4ED8]"
                />
                <span>Remember me</span>
              </label>
              <button
                type="button"
                onClick={() => setShowResetModal(true)}
                className="text-sm text-[#1D4ED8] hover:text-[#1E40AF] font-medium"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="z-btn z-btn-primary w-full min-h-[44px]"
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#E2E8F0] flex items-center justify-between text-sm">
            <span className="text-[#475569]">Administrator?</span>
            <Link
              to="/admin-login"
              className="text-[#1D4ED8] hover:text-[#1E40AF] font-medium"
            >
              Admin sign in →
            </Link>
          </div>
        </div>
      </main>

      {showResetModal && (
        <div
          className="fixed inset-0 bg-[#0F172A]/45 flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="emp-reset-title"
        >
          <div className="bg-white border border-[#E2E8F0] rounded-lg max-w-md w-full p-6">
            <h3 id="emp-reset-title" className="text-lg font-semibold text-[#0F172A]">
              Reset password
            </h3>
            <p className="text-sm text-[#475569] mt-2 leading-relaxed">
              Please reach out to your HR team or workspace administrator to
              update your employee sign-in credentials.
            </p>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="z-btn z-btn-primary"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default EmployeeLogin;
