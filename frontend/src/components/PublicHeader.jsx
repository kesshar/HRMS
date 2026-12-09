import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import BrandMark from "./BrandMark";

const NAV_ITEMS = [
  { to: "/features", label: "Platform" },
  { to: "/solutions", label: "Solutions" },
  { to: "/pricing", label: "Pricing" },
  { to: "/resources", label: "Notes" },
];

export default function PublicHeader() {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E3DE] bg-[#F7F7F5]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-[#14191F] no-underline"
          >
            <BrandMark size={28} />
            <span className="font-heading text-base font-semibold tracking-tight text-[#14191F]">
              Zenith HR
            </span>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-[#ECECE8] text-[#14191F]"
                      : "text-[#4A5562] hover:bg-[#ECECE8]/70 hover:text-[#14191F]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden items-center gap-2.5 lg:flex">
          <Link to="/employee-login" className="z-btn z-btn-ghost z-btn-sm">
            Employee Portal
          </Link>
          <Link to="/admin-login" className="z-btn z-btn-secondary z-btn-sm">
            Admin Sign In
          </Link>
          <Link to="/register-org" className="z-btn z-btn-primary z-btn-sm">
            Create Workspace
          </Link>
        </div>

        <button
          type="button"
          className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#E2E3DE] bg-white text-[#14191F] lg:hidden"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
        >
          <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            {mobileOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#E2E3DE] bg-white px-4 py-4 lg:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {NAV_ITEMS.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-md px-3 py-2 text-sm font-medium ${
                    active ? "bg-[#EAF3F1] text-[#0F4C45]" : "text-[#4A5562] hover:bg-[#F1F1EE]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-4 grid grid-cols-1 gap-2 border-t border-[#ECECE8] pt-4">
            <Link
              to="/register-org"
              onClick={() => setMobileOpen(false)}
              className="z-btn z-btn-primary w-full"
            >
              Create Workspace
            </Link>
            <Link
              to="/admin-login"
              onClick={() => setMobileOpen(false)}
              className="z-btn z-btn-secondary w-full"
            >
              Admin Sign In
            </Link>
            <Link
              to="/employee-login"
              onClick={() => setMobileOpen(false)}
              className="z-btn z-btn-ghost w-full border border-[#E2E3DE]"
            >
              Employee Portal
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
