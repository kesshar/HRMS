import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";

function WorkspaceShell({ prefix, isEmployee = false }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-[#F7F7F5] text-[#14191F]">
      <Sidebar
        prefix={prefix}
        isEmployee={isEmployee}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export function AdminLayout() {
  return <WorkspaceShell prefix="/admin" isEmployee={false} />;
}

export function EmployeeLayout() {
  return <WorkspaceShell prefix="/employee" isEmployee={true} />;
}
