import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import PageHeader from "../components/PageHeader";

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
      if (Array.isArray(data)) setEmployees(data);
      else setEmployees([]);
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
      `Are you sure you want to delete ${name}? This action cannot be undone.`
    );
    if (!confirmDelete) return;

    try {
      await API.delete(`/employees/${id}`);
      setEmployees((prev) => prev.filter((emp) => emp._id !== id));
    } catch (err) {
      console.error("Delete failed:", err);
      alert("Failed to delete employee. Please try again.");
    }
  };

  const departments = ["All", ...new Set(employees.map((emp) => emp.department).filter(Boolean))];
  const roles = ["All", ...new Set(employees.map((emp) => emp.role).filter(Boolean))];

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

  const activeCount = employees.filter((e) => e.isActive !== false).length;

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#E2E3DE] border-t-[#0F4C45]" />
          <p className="mt-3 text-sm text-[#4A5562]">Loading employee directory...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="People"
        title="Employee Directory"
        description="Manage staff accounts, department assignments, and roles."
        actions={
          <button
            type="button"
            onClick={() => navigate("/admin/add-employee")}
            className="z-btn z-btn-primary z-btn-sm"
          >
            + Add Employee
          </button>
        }
      />

      {/* Summary Bar */}
      <div className="z-panel mb-6 grid grid-cols-2 divide-y divide-[#E2E3DE] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">Total</p>
          <p className="font-heading mt-1 text-xl font-semibold tabular-nums text-[#14191F]">
            {employees.length}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">Active</p>
          <p className="font-heading mt-1 text-xl font-semibold tabular-nums text-[#0F5E3C]">
            {activeCount}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">Departments</p>
          <p className="font-heading mt-1 text-xl font-semibold tabular-nums text-[#14191F]">
            {Math.max(0, departments.length - 1)}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">Matching</p>
          <p className="font-heading mt-1 text-xl font-semibold tabular-nums text-[#14191F]">
            {filteredEmployees.length}
          </p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="z-panel mb-6 p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
          <div className="md:col-span-5">
            <label htmlFor="emp-search" className="z-label">
              Search directory
            </label>
            <input
              id="emp-search"
              type="text"
              placeholder="Name, email, role, or department..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="z-input"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="emp-dept" className="z-label">
              Department
            </label>
            <select
              id="emp-dept"
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
              className="z-select"
            >
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="emp-role" className="z-label">
              Role
            </label>
            <select
              id="emp-role"
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="z-select"
            >
              {roles.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between gap-2 md:col-span-2 md:justify-end">
            <div className="inline-flex rounded-md border border-[#C9CBC4] bg-[#F7F7F5] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                aria-label="Table view"
                className={`rounded px-2.5 py-1.5 text-xs font-medium ${
                  viewMode === "table" ? "bg-white text-[#14191F] shadow-xs" : "text-[#5D6775]"
                }`}
              >
                Table
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                aria-label="Grid view"
                className={`rounded px-2.5 py-1.5 text-xs font-medium ${
                  viewMode === "grid" ? "bg-white text-[#14191F] shadow-xs" : "text-[#5D6775]"
                }`}
              >
                Cards
              </button>
            </div>
          </div>
        </div>

        {(searchTerm || selectedDepartment !== "All" || selectedRole !== "All") && (
          <div className="mt-3 flex justify-end border-t border-[#ECECE8] pt-3">
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setSelectedDepartment("All");
                setSelectedRole("All");
              }}
              className="text-xs font-medium text-[#0F4C45] hover:underline"
            >
              Clear active filters
            </button>
          </div>
        )}
      </div>

      {/* Employee Data View */}
      {filteredEmployees.length > 0 ? (
        viewMode === "table" ? (
          <div className="z-panel overflow-hidden">
            <div className="z-table-wrap">
              <table className="z-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Email</th>
                    <th>Department</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEmployees.map((emp) => (
                    <tr key={emp._id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EAF3F1] text-xs font-semibold text-[#0F4C45]">
                            {emp.name?.charAt(0)?.toUpperCase() || "?"}
                          </div>
                          <span className="font-medium text-[#14191F]">{emp.name}</span>
                        </div>
                      </td>
                      <td className="text-[#4A5562]">{emp.email}</td>
                      <td>
                        <span className="z-badge">{emp.department}</span>
                      </td>
                      <td className="text-[#4A5562]">{emp.role}</td>
                      <td>
                        <span
                          className={`z-badge ${
                            emp.isActive !== false ? "z-badge-success" : "z-badge-danger"
                          }`}
                        >
                          {emp.isActive !== false ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => navigate(`/admin/edit-employee/${emp._id}`)}
                            className="z-btn z-btn-secondary z-btn-sm"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(emp._id, emp.name)}
                            className="z-btn z-btn-ghost z-btn-sm text-[#991B1B] hover:bg-[#FEF2F2]"
                          >
                            Delete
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
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredEmployees.map((emp) => (
              <div key={emp._id} className="z-panel flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EAF3F1] text-sm font-semibold text-[#0F4C45]">
                        {emp.name?.charAt(0)?.toUpperCase() || "?"}
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate font-heading text-sm font-semibold text-[#14191F]">
                          {emp.name}
                        </h3>
                        <p className="truncate text-xs text-[#5D6775]">{emp.role}</p>
                      </div>
                    </div>
                    <span className="z-badge">{emp.department}</span>
                  </div>
                  <p className="mt-3 truncate text-sm text-[#4A5562]">{emp.email}</p>
                </div>

                <div className="mt-4 flex gap-2 border-t border-[#ECECE8] pt-3">
                  <button
                    type="button"
                    onClick={() => navigate(`/admin/edit-employee/${emp._id}`)}
                    className="z-btn z-btn-secondary z-btn-sm flex-1"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(emp._id, emp.name)}
                    className="z-btn z-btn-ghost z-btn-sm flex-1 text-[#991B1B] hover:bg-[#FEF2F2]"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="z-panel p-12 text-center">
          <h3 className="font-heading text-base font-semibold text-[#14191F]">
            No matching employees
          </h3>
          <p className="mt-1 text-sm text-[#5D6775]">
            Adjust your search query or clear filters to see all records.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchTerm("");
              setSelectedDepartment("All");
              setSelectedRole("All");
            }}
            className="z-btn z-btn-secondary z-btn-sm mt-4"
          >
            Reset Filters
          </button>
        </div>
      )}
    </div>
  );
}

export default Employees;
