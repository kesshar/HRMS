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
    if (!email) newErrors.email = "Work email is required";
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
        general: "Invalid work email or password.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#F7F7F5] text-[#14191F]">
      {/* Left Context Column */}
      <div className="hidden w-5/12 flex-col justify-between bg-[#0F4C45] p-10 text-white lg:flex">
        <div>
          <Link to="/" className="inline-flex items-center gap-2.5 text-white no-underline">
            <BrandMark size={28} />
            <span className="font-heading text-lg font-semibold">Zenith HR</span>
          </Link>

          <div className="mt-16 max-w-sm">
            <p className="font-mono text-xs uppercase tracking-wider text-[#99F6E4]">
              Employee Portal
            </p>
            <h1 className="font-heading mt-3 text-3xl font-semibold leading-snug text-white">
              Access your daily work and pay records.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#D1FAE5]">
              Check in during live attendance windows, manage assigned tasks, submit leave requests, and download your monthly payslips.
            </p>
          </div>
        </div>

        <div className="border-t border-white/15 pt-6">
          <p className="text-xs font-medium uppercase tracking-wider text-[#99F6E4]">
            Self-service tools
          </p>
          <ul className="mt-3 space-y-2 text-sm text-[#ECFDF5]">
            <li>• GPS-verified check-in & attendance history</li>
            <li>• Casual, Sick, and Privilege leave balances</li>
            <li>• Monthly salary breakdown & PDF download</li>
          </ul>
        </div>
      </div>

      {/* Right Form Column */}
      <div className="flex flex-1 items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link to="/" className="inline-flex items-center gap-2.5 text-[#14191F] no-underline">
              <BrandMark size={28} />
              <span className="font-heading text-base font-semibold">Zenith HR</span>
            </Link>
            <Link to="/" className="text-sm font-medium text-[#4A5562] hover:text-[#14191F]">
              Home
            </Link>
          </div>

          <div className="z-panel p-6 sm:p-8">
            <div className="mb-6">
              <h2 className="font-heading text-2xl font-semibold text-[#14191F]">
                Employee sign in
              </h2>
              <p className="mt-1.5 text-sm text-[#4A5562]">
                Use the credentials provided by your organization administrator.
              </p>
            </div>

            {errors.general && (
              <div
                role="alert"
                className="mb-5 flex items-center gap-2.5 rounded-md border border-[#F8C4C4] bg-[#FEF2F2] px-3.5 py-2.5 text-sm text-[#991B1B]"
              >
                <svg className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>{errors.general}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="emp-email" className="z-label">
                  Work email
                </label>
                <input
                  id="emp-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors({ ...errors, email: null });
                  }}
                  className={`z-input ${errors.email ? "border-[#DC2626]" : ""}`}
                  placeholder="you@company.com"
                  autoComplete="email"
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-[#991B1B]">{errors.email}</p>
                )}
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="emp-password" className="z-label mb-0">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowResetModal(true)}
                    className="text-xs font-medium text-[#0F4C45] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="emp-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errors.password) setErrors({ ...errors, password: null });
                    }}
                    className={`z-input pr-16 ${errors.password ? "border-[#DC2626]" : ""}`}
                    placeholder="Enter password"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded px-1.5 py-0.5 text-xs font-medium text-[#4A5562] hover:bg-[#F1F1EE] hover:text-[#14191F]"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-xs text-[#991B1B]">{errors.password}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="z-btn z-btn-primary mt-2 w-full"
              >
                {loading ? "Signing in..." : "Sign in to Employee Portal"}
              </button>
            </form>

            <div className="mt-6 border-t border-[#ECECE8] pt-5 text-center">
              <Link
                to="/admin-login"
                className="text-sm font-medium text-[#4A5562] hover:text-[#0F4C45]"
              >
                Sign in as an administrator instead →
              </Link>
            </div>
          </div>
        </div>
      </div>

      {showResetModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14191F]/45 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowResetModal(false);
          }}
        >
          <div className="z-panel w-full max-w-md p-6">
            <h3 className="font-heading text-lg font-semibold text-[#14191F]">
              Reset Employee Password
            </h3>
            <p className="mt-2 text-sm text-[#4A5562]">
              Employee account passwords are managed by your organization&apos;s HR administrator. Reach out to your HR team to issue updated credentials.
            </p>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="z-btn z-btn-secondary z-btn-sm"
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
