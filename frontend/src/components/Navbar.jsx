import { useNavigate } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import API, { resolveAssetUrl } from "../services/api";

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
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

function Navbar({ onOpenMobileMenu = () => {} }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [failedProfileSrc, setFailedProfileSrc] = useState(null);
  const dropdownRef = useRef(null);

  const token = localStorage.getItem("employeeToken");
  const storedRole = (localStorage.getItem("userRole") || "").toLowerCase();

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
        if (err.response?.status === 401) {
          localStorage.removeItem("employeeToken");
        }
      }
    })();
  }, [token]);

  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleLogout = () => {
    ["employeeToken", "userRole", "userId"].forEach((k) =>
      localStorage.removeItem(k)
    );
    navigate("/");
  };

  const decoded = token ? decodeJwt(token) : null;
  const isAdmin = storedRole === "admin" || storedRole === "hr";
  const displayName =
    user?.name || user?.companyName || decoded?.name || (isAdmin ? "Workspace Admin" : "Employee");
  const initial = displayName.charAt(0).toUpperCase();
  const email = user?.email || decoded?.email || (isAdmin ? "Administrator" : "Employee");

  const dateStr = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  const profileSrc = resolveAssetUrl(user?.profilePic || user?.profileImage);

  return (
    <header className="sticky top-0 z-30 border-b border-[#E2E3DE] bg-white">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#E2E3DE] bg-white text-[#14191F] hover:bg-[#F1F1EE] lg:hidden"
            aria-label="Open navigation menu"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <div className="flex min-w-0 items-center gap-3">
            <span className="truncate text-sm font-medium text-[#14191F]">
              {getGreeting()}, <span className="text-[#0F4C45]">{displayName.split(" ")[0]}</span>
            </span>
            <span className="hidden h-4 w-px bg-[#E2E3DE] sm:inline-block" />
            <span className="hidden text-xs font-medium text-[#5D6775] sm:inline-block">
              {dateStr}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <span className="z-badge z-badge-brand hidden sm:inline-flex">
            {isAdmin ? "Admin" : "Employee"}
          </span>

          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setShowProfileMenu((p) => !p)}
              aria-haspopup="true"
              aria-expanded={showProfileMenu}
              className="flex items-center gap-2.5 rounded-md border border-transparent px-2 py-1 text-left transition-colors hover:border-[#E2E3DE] hover:bg-[#F7F7F5]"
            >
              {profileSrc && failedProfileSrc !== profileSrc ? (
                <img
                  src={profileSrc}
                  alt={displayName}
                  onError={() => setFailedProfileSrc(profileSrc)}
                  className="h-7 w-7 rounded-full border border-[#E2E3DE] object-cover"
                />
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0F4C45] text-xs font-semibold text-white">
                  {initial}
                </div>
              )}

              <div className="hidden max-w-[140px] md:block">
                <p className="truncate text-xs font-semibold text-[#14191F]">
                  {displayName}
                </p>
              </div>

              <svg
                className={`h-3.5 w-3.5 text-[#5D6775] transition-transform ${
                  showProfileMenu ? "rotate-180" : ""
                }`}
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {showProfileMenu && (
              <div
                role="menu"
                className="absolute right-0 mt-1.5 w-56 rounded-lg border border-[#E2E3DE] bg-white py-1.5 shadow-md"
              >
                <div className="border-b border-[#ECECE8] px-3.5 py-2.5">
                  <p className="truncate text-sm font-semibold text-[#14191F]">
                    {displayName}
                  </p>
                  <p className="truncate text-xs text-[#5D6775]">{email}</p>
                </div>

                <div className="py-1">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowProfileMenu(false);
                      navigate(isAdmin ? "/admin/dashboard" : "/employee/profile");
                    }}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm text-[#4A5562] hover:bg-[#F1F1EE] hover:text-[#14191F]"
                  >
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    {isAdmin ? "Workspace Dashboard" : "My Profile"}
                  </button>
                </div>

                <div className="border-t border-[#ECECE8] pt-1">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm text-[#991B1B] hover:bg-[#FEF2F2]"
                  >
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                    </svg>
                    Sign out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
