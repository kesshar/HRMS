import { Link } from "react-router-dom";
import BrandMark from "./BrandMark";

export default function PublicFooter() {
  return (
    <footer className="bg-white border-t border-[#E2E8F0] mt-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-center gap-2.5">
          <BrandMark size={26} />
          <div>
            <p className="text-sm font-semibold text-[#0F172A] font-display">Zenith HR</p>
            <p className="text-xs text-[#475569]">Calm, accessible workplace operations.</p>
          </div>
        </div>

        <nav className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#475569]" aria-label="Footer navigation">
          <Link to="/features" className="hover:text-[#1D4ED8] py-1">Features</Link>
          <Link to="/solutions" className="hover:text-[#1D4ED8] py-1">Solutions</Link>
          <Link to="/pricing" className="hover:text-[#1D4ED8] py-1">Pricing</Link>
          <Link to="/resources" className="hover:text-[#1D4ED8] py-1">Guides</Link>
          <Link to="/admin-login" className="hover:text-[#1D4ED8] py-1">Admin Sign In</Link>
          <Link to="/employee-login" className="hover:text-[#1D4ED8] py-1">Employee Sign In</Link>
        </nav>
      </div>
    </footer>
  );
}
