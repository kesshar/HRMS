import { Link } from "react-router-dom";
import BrandMark from "./BrandMark";

export default function PublicFooter() {
  return (
    <footer className="border-t border-[#E2E3DE] bg-white">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-start">
          <div className="max-w-xs">
            <div className="flex items-center gap-2.5">
              <BrandMark size={24} />
              <span className="font-heading text-sm font-semibold text-[#14191F]">
                Zenith HR
              </span>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-[#5D6775]">
              Multi-tenant HR operations software for employee directories, verified attendance, leave policies, payroll runs, and team workflows.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
                Product
              </p>
              <ul className="mt-3 space-y-2 text-sm text-[#4A5562]">
                <li><Link to="/features" className="hover:text-[#0F4C45]">Platform</Link></li>
                <li><Link to="/solutions" className="hover:text-[#0F4C45]">Solutions</Link></li>
                <li><Link to="/pricing" className="hover:text-[#0F4C45]">Pricing</Link></li>
                <li><Link to="/resources" className="hover:text-[#0F4C45]">Engineering Notes</Link></li>
              </ul>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
                Access
              </p>
              <ul className="mt-3 space-y-2 text-sm text-[#4A5562]">
                <li><Link to="/register-org" className="hover:text-[#0F4C45]">Register Organization</Link></li>
                <li><Link to="/admin-login" className="hover:text-[#0F4C45]">Admin Sign In</Link></li>
                <li><Link to="/employee-login" className="hover:text-[#0F4C45]">Employee Sign In</Link></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col justify-between gap-2 border-t border-[#ECECE8] pt-6 text-xs text-[#5D6775] sm:flex-row sm:items-center">
          <span>Zenith HR Management Platform</span>
          <span>Role-based workspaces for HR administrators and employees</span>
        </div>
      </div>
    </footer>
  );
}
