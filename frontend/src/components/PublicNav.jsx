import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import BrandMark from "./BrandMark";

const NAV_LINKS = [
  { to: "/features", label: "Features" },
  { to: "/solutions", label: "Solutions" },
  { to: "/pricing", label: "Pricing" },
];

export default function PublicNav() {
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#E2E8F0]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 text-[#0F172A] font-semibold text-lg tracking-tight min-h-[40px]"
        >
          <BrandMark size={30} />
          <span className="font-display">Zenith HR</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors min-h-[40px] inline-flex items-center ${
                  active
                    ? "bg-[#EFF6FF] text-[#1D4ED8]"
                    : "text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <Link
            to="/employee-login"
            className="px-3 py-2 text-sm font-medium text-[#475569] hover:text-[#0F172A] rounded-lg hover:bg-[#F1F5F9] transition-colors min-h-[40px] inline-flex items-center"
          >
            Employee sign in
          </Link>
          <Link
            to="/admin-login"
            className="z-btn z-btn-secondary"
          >
            Admin sign in
          </Link>
          <Link
            to="/register-org"
            className="z-btn z-btn-primary"
          >
            Create workspace
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#CBD5E1] text-[#0F172A] bg-white hover:bg-[#F1F5F9]"
        >
          {mobileOpen ? (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          )}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#E2E8F0] bg-white px-4 py-4 space-y-2">
          <nav className="flex flex-col space-y-1" aria-label="Mobile navigation">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`px-3 py-2.5 rounded-lg text-sm font-medium min-h-[44px] flex items-center ${
                    active
                      ? "bg-[#EFF6FF] text-[#1D4ED8]"
                      : "text-[#1E293B] hover:bg-[#F1F5F9]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="pt-3 border-t border-[#E2E8F0] flex flex-col gap-2">
            <Link
              to="/employee-login"
              onClick={() => setMobileOpen(false)}
              className="z-btn z-btn-secondary w-full"
            >
              Employee sign in
            </Link>
            <Link
              to="/admin-login"
              onClick={() => setMobileOpen(false)}
              className="z-btn z-btn-secondary w-full"
            >
              Admin sign in
            </Link>
            <Link
              to="/register-org"
              onClick={() => setMobileOpen(false)}
              className="z-btn z-btn-primary w-full"
            >
              Create workspace
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
