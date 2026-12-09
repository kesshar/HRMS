import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import API from "../services/api";
import PageHeader from "../components/PageHeader";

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
        setError("Failed to load employee data");
      } finally {
        setIsLoading(false);
      }
    };

    fetchEmployee();
  }, [id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name.trim() || !formData.email.trim()) {
      setError("Name and email are required");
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
      setError(err.response?.data?.message || "Failed to update employee");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#E2E3DE] border-t-[#0F4C45]" />
          <p className="mt-3 text-sm text-[#4A5562]">Loading employee details...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow="People / Directory"
        title="Edit Employee"
        description="Update profile information, department, and role assignment."
        actions={
          <button
            type="button"
            onClick={() => navigate("/admin/employees")}
            className="z-btn z-btn-secondary z-btn-sm"
          >
            ← Back to Directory
          </button>
        }
      />

      <div className="z-panel overflow-hidden">
        <div className="flex items-center gap-4 border-b border-[#E2E3DE] bg-[#F1F1EE] px-6 py-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#0F4C45] text-base font-semibold text-white">
            {formData.name ? formData.name.charAt(0).toUpperCase() : "?"}
          </div>
          <div className="min-w-0">
            <h2 className="truncate font-heading text-base font-semibold text-[#14191F]">
              {formData.name || "Employee"}
            </h2>
            <p className="truncate text-sm text-[#4A5562]">{formData.email}</p>
            <p className="mt-0.5 font-mono text-xs text-[#5D6775]">ID: {id}</p>
          </div>
        </div>

        {error && (
          <div className="border-b border-[#F8C4C4] bg-[#FEF2F2] px-6 py-3 text-sm text-[#991B1B]" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="edit-name" className="z-label">
                Full Name <span className="text-[#991B1B]">*</span>
              </label>
              <input
                id="edit-name"
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="z-input"
                required
              />
            </div>

            <div>
              <label htmlFor="edit-email" className="z-label">
                Email Address <span className="text-[#991B1B]">*</span>
              </label>
              <input
                id="edit-email"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="z-input"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="edit-dept" className="z-label">
                Department
              </label>
              <select
                id="edit-dept"
                name="department"
                value={formData.department}
                onChange={handleChange}
                className="z-select"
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
              <label htmlFor="edit-role" className="z-label">
                Role / Position
              </label>
              <input
                id="edit-role"
                type="text"
                name="role"
                value={formData.role}
                onChange={handleChange}
                className="z-input"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#ECECE8] pt-5">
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
