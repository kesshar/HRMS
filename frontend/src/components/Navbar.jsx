import { useNavigate } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import API from "../services/api";
import BrandMark from "./BrandMark";

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}

function decodeJwt(t) {
  try {
    const parts = t.split(".");
    if (parts.length < 2) return null;
    let payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const pad = payload.length % 4;
    if (pad) payload += "=".repeat(4 - pad);
    return JSON.parse(atob(payload));
  } catch {
    return null;
  }
}

function Navbar({ onMenuToggle }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [failedProfileSrc, setFailedProfileSrc] = useState(null);
  const dropdownRef = useRef(null);

  const token = localStorage.getItem("employeeToken");
  const baseURL = (API?.defaults?.baseURL || "").replace(/\/api\/?$/, "");

  useEffect(() => {
    if (!token) return;
    (async () => {
      try {
        const decoded = decodeJwt(token);
        if (!decoded) return;
        const role = decoded.role?.toUpperCase();
        if (["EMPLOYEE", "ADMIN", "HR"].includes(role)) {
          const res = await API.get("/auth/profile");
          setUser(res.data);
        }
      } catch (err) {
        if (err.response?.status === 401) localStorage.removeItem("employeeToken");
      }
    })();
  }, [token]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowProfileMenu(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setShowProfileMenu(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleLogout = () => {
    ["employeeToken", "userRole", "userId"].forEach((k) =>
      localStorage.removeItem(k)
    );
    navigate("/");
  };

  const decoded = token ? decodeJwt(token) : null;
  const role = (localStorage.getItem("userRole") || decoded?.role || "").toLowerCase();
  const isAdmin = role === "admin" || role === "hr";
  const displayName =
    user?.companyName || user?.name || decoded?.name || (isAdmin ? "Workspace Admin" : "Team Member");
  const firstName = displayName.split(" ")[0];
  const initial = displayName.charAt(0).toUpperCase();
  const email = user?.email || decoded?.email || "";

  const dateStr = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  const profilePath = user?.profilePic || user?.profileImage;
  const profileSrc = profilePath
    ? /^(https?:|data:|blob:)/i.test(profilePath)
      ? profilePath
      : `${baseURL}${profilePath.startsWith("/") ? "" : "/"}${profilePath}`
    : null;

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-[#E2E8F0]">
      <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          {onMenuToggle && (
            <button
              type="button"
              onClick={onMenuToggle}
              aria-label="Toggle navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#CBD5E1] text-[#0F172A] bg-white hover:bg-[#F1F5F9] flex-shrink-0"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          )}

          <div className="lg:hidden flex-shrink-0">
            <BrandMark size={28} />
          </div>

          <div className="min-w-0 flex items-center gap-3">
            <div className="min-w-0">
              <p className="text-xs text-[#475569] leading-none">
                Good {getGreeting()},
              </p>
              <p className="text-sm sm:text-base font-semibold text-[#0F172A] truncate mt-0.5 font-display">
                {firstName}
              </p>
            </div>
            <span className="hidden sm:inline-block text-xs font-medium text-[#475569] pl-3 border-l border-[#E2E8F0]">
              {dateStr}
            </span>
          </div>
        </div>

        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setShowProfileMenu((prev) => !prev)}
            aria-haspopup="menu"
            aria-expanded={showProfileMenu}
            className="inline-flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg border border-transparent hover:border-[#E2E8F0] hover:bg-[#F8FAFC] transition-colors min-h-[44px]"
          >
            <div className="relative flex-shrink-0">
              {profileSrc && failedProfileSrc !== profileSrc ? (
                <img
                  src={profileSrc}
                  alt={displayName}
                  className="w-8 h-8 rounded-full object-cover border border-[#E2E8F0]"
                  onError={() => setFailedProfileSrc(profileSrc)}
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-[#1D4ED8] text-white flex items-center justify-center text-xs font-semibold">
                  {initial}
                </div>
              )}
            </div>

            <div className="hidden sm:block text-left max-w-[160px]">
              <p className="text-sm font-medium text-[#0F172A] truncate leading-tight">
                {displayName}
              </p>
              <p className="text-xs text-[#047857] leading-tight">
                {isAdmin ? "Administrator" : "Employee"}
              </p>
            </div>

            <svg
              className={`w-4 h-4 text-[#475569] transition-transform ${
                showProfileMenu ? "rotate-180" : ""
              }`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6" />
            </svg>
          </button>

          {showProfileMenu && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-60 bg-white border border-[#E2E8F0] rounded-lg py-1.5 z-50"
            >
              <div className="px-4 py-2.5 border-b border-[#E2E8F0]">
                <p className="text-sm font-semibold text-[#0F172A] truncate">
                  {displayName}
                </p>
                {email && (
                  <p className="text-xs text-[#475569] truncate mt-0.5">{email}</p>
                )}
              </div>

              <div className="py-1">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowProfileMenu(false);
                    navigate(isAdmin ? "/admin/dashboard" : "/employee/profile");
                  }}
                  className="w-full text-left px-4 py-2.5 text-sm text-[#1E293B] hover:bg-[#F1F5F9] flex items-center gap-2.5 min-h-[40px]"
                >
                  <svg className="w-4 h-4 text-[#475569]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  <span>{isAdmin ? "Dashboard" : "My profile"}</span>
                </button>
              </div>

              <div className="border-t border-[#E2E8F0] pt-1">
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleLogout}
                  className="w-full text-left px-4 py-2.5 text-sm text-[#B91C1C] hover:bg-[#FEF2F2] flex items-center gap-2.5 min-h-[40px]"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;
