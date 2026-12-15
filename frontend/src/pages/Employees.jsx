import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";

function Employees() {
  const navigate = useNavigate();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("All");
  const [selectedRole, setSelectedRole] = useState("All");
  const [viewMode, setViewMode] = useState("table");

  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      const res = await API.get("/employees");
      const data = res.data;
      setEmployees(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error fetching employees:", err);
      if (err.response && err.response.status === 401) {
        navigate("/");
      }
      setEmployees([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id, name) => {
    const confirmDelete = window.confirm(
      `Remove ${name} from the employee directory? This action cannot be undone.`
    );
    if (!confirmDelete) return;

    try {
      await API.delete(`/employees/${id}`);
      setEmployees((prev) => prev.filter((emp) => emp._id !== id));
    } catch (err) {
      console.error("Delete failed:", err);
      alert("Failed to remove employee. Please try again.");
    }
  };

  const departments = [
    "All",
    ...new Set(employees.map((emp) => emp.department).filter(Boolean)),
  ];
  const roles = [
    "All",
    ...new Set(employees.map((emp) => emp.role).filter(Boolean)),
  ];

  const filteredEmployees = employees.filter((emp) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      emp.name?.toLowerCase().includes(q) ||
      emp.email?.toLowerCase().includes(q) ||
      emp.role?.toLowerCase().includes(q) ||
      emp.department?.toLowerCase().includes(q);

    const matchesDepartment =
      selectedDepartment === "All" || emp.department === selectedDepartment;
    const matchesRole = selectedRole === "All" || emp.role === selectedRole;

    return matchesSearch && matchesDepartment && matchesRole;
  });

  const departmentStats = departments
    .filter((d) => d !== "All")
    .map((dept) => ({
      name: dept,
      count: employees.filter((e) => e.department === dept).length,
    }));

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-[#E2E8F0] border-t-[#1D4ED8] rounded-full animate-spin mx-auto" />
          <p className="mt-3 text-sm text-[#475569]">Loading employee directory...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A]">
            Employee Directory
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            View, search, and maintain your organization&apos;s team records.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate("/admin/add-employee")}
          className="z-btn z-btn-primary self-start sm:self-auto"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
          <span>Add Employee</span>
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="z-panel p-4">
          <p className="text-xs font-medium text-[#475569]">Total Employees</p>
          <p className="text-2xl font-semibold text-[#0F172A] mt-1 tabular-nums">
            {employees.length}
          </p>
        </div>
        <div className="z-panel p-4">
          <p className="text-xs font-medium text-[#475569]">Departments</p>
          <p className="text-2xl font-semibold text-[#0F172A] mt-1 tabular-nums">
            {Math.max(0, departments.length - 1)}
          </p>
        </div>
        <div className="z-panel p-4">
          <p className="text-xs font-medium text-[#475569]">Active Records</p>
          <p className="text-2xl font-semibold text-[#047857] mt-1 tabular-nums">
            {employees.filter((e) => e.isActive !== false).length}
          </p>
        </div>
        <div className="z-panel p-4">
          <p className="text-xs font-medium text-[#475569]">Showing</p>
          <p className="text-2xl font-semibold text-[#1D4ED8] mt-1 tabular-nums">
            {filteredEmployees.length}
          </p>
        </div>
      </div>

      {/* Filters & Department Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <section className="z-panel p-5">
          <h2 className="text-sm font-semibold text-[#0F172A] mb-4">
            Departments
          </h2>
          {departmentStats.length > 0 ? (
            <div className="space-y-3">
              {departmentStats.map((dept) => {
                const percentage =
                  employees.length > 0
                    ? Math.round((dept.count / employees.length) * 100)
                    : 0;
                return (
                  <div key={dept.name}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-[#1E293B] font-medium">{dept.name}</span>
                      <span className="text-[#475569] tabular-nums">{dept.count}</span>
                    </div>
                    <div className="w-full bg-[#F1F5F9] h-2 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${percentage}%` }}
                        className="h-2 rounded-full bg-[#1D4ED8]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-[#475569]">No departments recorded.</p>
          )}
        </section>

        <section className="lg:col-span-3 z-panel p-5 flex flex-col justify-between gap-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <label htmlFor="emp-search" className="z-label">
                Search
              </label>
              <input
                id="emp-search"
                type="text"
                placeholder="Search by name, email, role..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="z-input"
              />
            </div>

            <div>
              <label htmlFor="emp-dept-filter" className="z-label">
                Department
              </label>
              <select
                id="emp-dept-filter"
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
                className="z-input"
              >
                {departments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="emp-role-filter" className="z-label">
                Role
              </label>
              <select
                id="emp-role-filter"
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="z-input"
              >
                {roles.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E2E8F0]">
            <div className="inline-flex rounded-lg border border-[#CBD5E1] overflow-hidden">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                aria-pressed={viewMode === "table"}
                className={`px-3.5 py-2 text-xs font-medium min-h-[38px] ${
                  viewMode === "table"
                    ? "bg-[#EFF6FF] text-[#1D4ED8]"
                    : "bg-white text-[#475569] hover:bg-[#F1F5F9]"
                }`}
              >
                Table view
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                aria-pressed={viewMode === "grid"}
                className={`px-3.5 py-2 text-xs font-medium border-l border-[#CBD5E1] min-h-[38px] ${
                  viewMode === "grid"
                    ? "bg-[#EFF6FF] text-[#1D4ED8]"
                    : "bg-white text-[#475569] hover:bg-[#F1F5F9]"
                }`}
              >
                Card view
              </button>
            </div>

            {(searchTerm || selectedDepartment !== "All" || selectedRole !== "All") && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm("");
                  setSelectedDepartment("All");
                  setSelectedRole("All");
                }}
                className="text-sm font-medium text-[#1D4ED8] hover:text-[#1E40AF]"
              >
                Clear filters
              </button>
            )}
          </div>
        </section>
      </div>

      {/* Directory Listing */}
      {filteredEmployees.length > 0 ? (
        viewMode === "table" ? (
          <div className="z-panel overflow-hidden">
            <div className="overflow-x-auto">
              <table className="z-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Email</th>
                    <th>Department</th>
                    <th>Role</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEmployees.map((emp) => (
                    <tr key={emp._id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] flex items-center justify-center text-sm font-semibold flex-shrink-0">
                            {emp.name?.charAt(0)?.toUpperCase() || "?"}
                          </div>
                          <span className="font-medium text-[#0F172A]">{emp.name}</span>
                        </div>
                      </td>
                      <td className="text-[#475569]">{emp.email}</td>
                      <td>
                        <span className="z-badge z-badge-info">
                          {emp.department || "Unassigned"}
                        </span>
                      </td>
                      <td className="text-[#475569]">{emp.role}</td>
                      <td className="text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => navigate(`/admin/edit-employee/${emp._id}`)}
                            className="px-3 py-1.5 rounded-lg text-xs font-medium border border-[#CBD5E1] bg-white text-[#1E293B] hover:bg-[#F1F5F9] min-h-[36px]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(emp._id, emp.name)}
                            className="px-3 py-1.5 rounded-lg text-xs font-medium border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2] min-h-[36px]"
                          >
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredEmployees.map((emp) => (
              <div key={emp._id} className="z-panel p-5 flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] flex items-center justify-center font-semibold flex-shrink-0">
                      {emp.name?.charAt(0)?.toUpperCase() || "?"}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-[#0F172A] truncate">{emp.name}</h3>
                      <p className="text-xs text-[#475569] truncate">{emp.role}</p>
                    </div>
                  </div>
                  <span className="z-badge z-badge-info flex-shrink-0">
                    {emp.department}
                  </span>
                </div>

                <p className="text-sm text-[#475569] truncate">{emp.email}</p>

                <div className="flex gap-2 pt-3 border-t border-[#E2E8F0]">
                  <button
                    type="button"
                    onClick={() => navigate(`/admin/edit-employee/${emp._id}`)}
                    className="z-btn z-btn-secondary flex-1"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(emp._id, emp.name)}
                    className="flex-1 z-btn border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2]"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="z-panel p-10 text-center">
          <h3 className="text-base font-semibold text-[#0F172A]">No employees found</h3>
          <p className="text-sm text-[#475569] mt-1">
            Try adjusting your search or filter criteria.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchTerm("");
              setSelectedDepartment("All");
              setSelectedRole("All");
            }}
            className="z-btn z-btn-primary mt-4"
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}

export default Employees;
