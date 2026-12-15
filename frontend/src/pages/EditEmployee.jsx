import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import API from "../services/api";

function EditEmployee() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    department: "",
    role: "",
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchEmployee = async () => {
      try {
        setIsLoading(true);
        const res = await API.get(`/employees/${id}`);
        setFormData(res.data);
        setError(null);
      } catch (err) {
        console.error("Error fetching employee:", err);
        setError("Failed to load employee details.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchEmployee();
  }, [id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim()) {
      setError("Name and email are required.");
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      await API.put(`/employees/${id}`, formData);
      navigate("/admin/employees", {
        state: { message: "Employee updated successfully!" },
      });
    } catch (err) {
      console.error("Update failed:", err);
      setError(err.response?.data?.message || "Failed to update employee.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-[#E2E8F0] border-t-[#1D4ED8] rounded-full animate-spin mx-auto" />
          <p className="mt-3 text-sm text-[#475569]">Loading employee details...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <nav aria-label="Breadcrumb" className="text-sm text-[#475569] flex items-center gap-2">
        <button
          type="button"
          onClick={() => navigate("/admin/employees")}
          className="text-[#1D4ED8] hover:text-[#1E40AF] font-medium"
        >
          ← Employees
        </button>
        <span aria-hidden="true">/</span>
        <span className="text-[#0F172A] font-medium">Edit Employee</span>
      </nav>

      <div>
        <h1 className="text-2xl font-semibold text-[#0F172A]">Edit Employee</h1>
        <p className="text-sm text-[#475569] mt-1">
          Update employee profile details. Changes take effect immediately.
        </p>
      </div>

      <div className="z-panel overflow-hidden">
        <div className="px-6 py-4 bg-[#F1F5F9] border-b border-[#E2E8F0] flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-[#1D4ED8] text-white flex items-center justify-center font-semibold text-base flex-shrink-0">
            {formData.name ? formData.name.charAt(0).toUpperCase() : "?"}
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">
              {formData.name || "Employee"}
            </h2>
            <p className="text-xs text-[#475569]">{formData.email}</p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mx-6 mt-6 bg-[#FEF2F2] border border-[#FECACA] rounded-lg p-3.5 flex items-center justify-between gap-3"
          >
            <span className="text-sm text-[#B91C1C]">{error}</span>
            <button
              type="button"
              onClick={() => setError(null)}
              aria-label="Dismiss error"
              className="text-[#B91C1C] font-medium text-sm"
            >
              ×
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label htmlFor="name" className="z-label">
              Full name <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              id="name"
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter full name"
              className="z-input"
              required
            />
          </div>

          <div>
            <label htmlFor="email" className="z-label">
              Work email <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              id="email"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Enter email address"
              className="z-input"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="department" className="z-label">
                Department
              </label>
              <select
                id="department"
                name="department"
                value={formData.department}
                onChange={handleChange}
                className="z-input"
              >
                <option value="">Select department</option>
                <option value="Engineering">Engineering</option>
                <option value="Design">Design</option>
                <option value="Marketing">Marketing</option>
                <option value="Sales">Sales</option>
                <option value="HR">Human Resources</option>
                <option value="Finance">Finance</option>
                <option value="Operations">Operations</option>
              </select>
            </div>

            <div>
              <label htmlFor="role" className="z-label">
                Role / Position
              </label>
              <input
                id="role"
                type="text"
                name="role"
                value={formData.role}
                onChange={handleChange}
                placeholder="e.g., Team Lead"
                className="z-input"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-5 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => navigate("/admin/employees")}
              className="z-btn z-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="z-btn z-btn-primary"
            >
              {isSubmitting ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditEmployee;
