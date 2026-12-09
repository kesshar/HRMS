import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import PageHeader from "../components/PageHeader";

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
        submit: error.response?.data?.message || error.response?.data?.error || "Failed to assign task. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const filteredEmployees = employees.filter(
    (emp) =>
      emp.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.department?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow="Operations / Tasks"
        title="Assign Task"
        description="Delegate a task with a target deadline to an employee."
        actions={
          <button
            type="button"
            onClick={() => navigate("/admin/tasks")}
            className="z-btn z-btn-secondary z-btn-sm"
          >
            ← Back to Tasks
          </button>
        }
      />

      <div className="z-panel overflow-hidden">
        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {errors.submit && (
            <div className="rounded-md border border-[#F8C4C4] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]" role="alert">
              {errors.submit}
            </div>
          )}

          <div>
            <label htmlFor="task-title" className="z-label">
              Task Title <span className="text-[#991B1B]">*</span>
            </label>
            <input
              id="task-title"
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g., Complete Q4 compliance audit"
              className={`z-input ${errors.title ? "border-[#DC2626]" : ""}`}
            />
            {errors.title && <p className="mt-1 text-xs text-[#991B1B]">{errors.title}</p>}
          </div>

          <div>
            <label htmlFor="task-desc" className="z-label">
              Description <span className="text-[#991B1B]">*</span>
            </label>
            <textarea
              id="task-desc"
              name="description"
              rows={4}
              value={formData.description}
              onChange={handleChange}
              placeholder="Scope, acceptance criteria, and deliverables..."
              className={`z-textarea ${errors.description ? "border-[#DC2626]" : ""}`}
            />
            {errors.description && (
              <p className="mt-1 text-xs text-[#991B1B]">{errors.description}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="task-emp-filter" className="z-label">
                Filter Employees
              </label>
              <input
                id="task-emp-filter"
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Filter by name or department..."
                className="z-input mb-2"
              />
              <label htmlFor="task-assignee" className="z-label">
                Assign To <span className="text-[#991B1B]">*</span>
              </label>
              <select
                id="task-assignee"
                name="assignedTo"
                value={formData.assignedTo}
                onChange={handleChange}
                className={`z-select ${errors.assignedTo ? "border-[#DC2626]" : ""}`}
              >
                <option value="">Select employee</option>
                {filteredEmployees.map((emp) => (
                  <option key={emp._id} value={emp._id}>
                    {emp.name} ({emp.department})
                  </option>
                ))}
              </select>
              {errors.assignedTo && (
                <p className="mt-1 text-xs text-[#991B1B]">{errors.assignedTo}</p>
              )}
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="task-priority" className="z-label">
                  Priority
                </label>
                <select
                  id="task-priority"
                  name="priority"
                  value={formData.priority}
                  onChange={handleChange}
                  className="z-select"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>

              <div>
                <label htmlFor="task-due" className="z-label">
                  Due Date <span className="text-[#991B1B]">*</span>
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
                  <p className="mt-1 text-xs text-[#991B1B]">{errors.dueDate}</p>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#ECECE8] pt-5">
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
