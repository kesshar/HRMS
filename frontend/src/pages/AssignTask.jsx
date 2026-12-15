import { useState, useEffect } from "react";
import API from "../services/api";
import { useNavigate } from "react-router-dom";

function AssignTask() {
  const navigate = useNavigate();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [errors, setErrors] = useState({});

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    assignedTo: "",
    priority: "medium",
    dueDate: "",
  });

  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    try {
      const res = await API.get("/employees");
      setEmployees(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error("Error fetching employees:", error);
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.title.trim()) newErrors.title = "Task title is required";
    if (!formData.description.trim()) newErrors.description = "Description is required";
    if (!formData.assignedTo) newErrors.assignedTo = "Please select an employee";
    if (!formData.dueDate) newErrors.dueDate = "Due date is required";
    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = validateForm();
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      setLoading(true);
      await API.post("/tasks", {
        ...formData,
        deadline: formData.dueDate,
      });
      navigate("/admin/tasks");
    } catch (error) {
      console.error("Error assigning task:", error);
      setErrors({
        submit:
          error.response?.data?.message ||
          error.response?.data?.error ||
          "Failed to assign task. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const filteredEmployees = employees.filter(
    (emp) =>
      emp.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.department?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <nav aria-label="Breadcrumb" className="text-sm text-[#475569] flex items-center gap-2">
        <button
          type="button"
          onClick={() => navigate("/admin/tasks")}
          className="text-[#1D4ED8] hover:text-[#1E40AF] font-medium"
        >
          ← Tasks
        </button>
        <span aria-hidden="true">/</span>
        <span className="text-[#0F172A] font-medium">Assign New Task</span>
      </nav>

      <div>
        <h1 className="text-2xl font-semibold text-[#0F172A]">Assign New Task</h1>
        <p className="text-sm text-[#475569] mt-1">
          Create a task and assign it to a team member.
        </p>
      </div>

      <div className="z-panel overflow-hidden">
        <div className="px-6 py-4 bg-[#F1F5F9] border-b border-[#E2E8F0]">
          <h2 className="text-base font-semibold text-[#0F172A]">Task Details</h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5" noValidate>
          {errors.submit && (
            <div
              role="alert"
              className="bg-[#FEF2F2] border border-[#FECACA] rounded-lg p-3.5 text-sm text-[#B91C1C]"
            >
              {errors.submit}
            </div>
          )}

          <div>
            <label htmlFor="task-title" className="z-label">
              Task title <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              id="task-title"
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g., Prepare quarterly onboarding checklist"
              className={`z-input ${errors.title ? "border-[#DC2626]" : ""}`}
            />
            {errors.title && (
              <p className="mt-1.5 text-xs text-[#B91C1C]">{errors.title}</p>
            )}
          </div>

          <div>
            <label htmlFor="task-desc" className="z-label">
              Description <span className="text-[#B91C1C]">*</span>
            </label>
            <textarea
              id="task-desc"
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={4}
              placeholder="Describe the task expectations and context..."
              className={`z-input min-h-[100px] ${errors.description ? "border-[#DC2626]" : ""}`}
            />
            {errors.description && (
              <p className="mt-1.5 text-xs text-[#B91C1C]">{errors.description}</p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label htmlFor="task-priority" className="z-label">
                Priority
              </label>
              <select
                id="task-priority"
                name="priority"
                value={formData.priority}
                onChange={handleChange}
                className="z-input"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>

            <div>
              <label htmlFor="task-due" className="z-label">
                Due date <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                id="task-due"
                type="date"
                name="dueDate"
                value={formData.dueDate}
                onChange={handleChange}
                min={new Date().toISOString().split("T")[0]}
                className={`z-input ${errors.dueDate ? "border-[#DC2626]" : ""}`}
              />
              {errors.dueDate && (
                <p className="mt-1.5 text-xs text-[#B91C1C]">{errors.dueDate}</p>
              )}
            </div>
          </div>

          <div className="space-y-2.5">
            <label htmlFor="task-assignee-search" className="z-label">
              Assign to <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              id="task-assignee-search"
              type="text"
              placeholder="Filter employees by name or department..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="z-input"
            />

            <div
              className={`border rounded-lg overflow-hidden max-h-60 overflow-y-auto divide-y divide-[#E2E8F0] ${
                errors.assignedTo ? "border-[#DC2626]" : "border-[#CBD5E1]"
              }`}
              role="radiogroup"
              aria-label="Select employee"
            >
              {filteredEmployees.length > 0 ? (
                filteredEmployees.map((emp) => (
                  <label
                    key={emp._id}
                    className={`flex items-center justify-between gap-3 px-4 py-3 cursor-pointer transition-colors ${
                      formData.assignedTo === emp._id
                        ? "bg-[#EFF6FF]"
                        : "bg-white hover:bg-[#F8FAFC]"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <input
                        type="radio"
                        name="assignedTo"
                        value={emp._id}
                        checked={formData.assignedTo === emp._id}
                        onChange={handleChange}
                        className="w-4 h-4 accent-[#1D4ED8]"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#0F172A] truncate">
                          {emp.name}
                        </p>
                        <p className="text-xs text-[#475569] truncate">{emp.email}</p>
                      </div>
                    </div>
                    <span className="z-badge z-badge-neutral flex-shrink-0">
                      {emp.department || "General"}
                    </span>
                  </label>
                ))
              ) : (
                <p className="px-4 py-6 text-center text-sm text-[#475569]">
                  No employees match your filter.
                </p>
              )}
            </div>
            {errors.assignedTo && (
              <p className="text-xs text-[#B91C1C]">{errors.assignedTo}</p>
            )}
          </div>

          <div className="pt-5 border-t border-[#E2E8F0] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate("/admin/tasks")}
              disabled={loading}
              className="z-btn z-btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={loading} className="z-btn z-btn-primary">
              {loading ? "Assigning..." : "Assign Task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AssignTask;
