import { useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";

function AddEmployee() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    department: "",
    role: "",
    password: "",
    skills: "",
    customDepartment: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = "Name is required";
    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = "Enter a valid email address";
    }
    if (!formData.department.trim()) {
      newErrors.department = "Department is required";
    } else if (
      formData.department === "Others" &&
      !formData.customDepartment.trim()
    ) {
      newErrors.customDepartment = "Please specify the department name";
    }
    if (!formData.role.trim()) newErrors.role = "Role is required";
    if (!formData.password) {
      newErrors.password = "Password is required";
    } else if (formData.password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }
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
      const submissionData = {
        ...formData,
        department:
          formData.department === "Others"
            ? formData.customDepartment
            : formData.department,
        skills: formData.skills
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      };
      delete submissionData.customDepartment;

      await API.post("/employees", submissionData);
      navigate("/admin/employees");
    } catch (err) {
      console.error("Error adding employee:", err);
      const errorMessage =
        err.response?.data?.error ||
        err.response?.data?.message ||
        "Failed to add employee. Please try again.";
      setErrors({ submit: errorMessage });
    } finally {
      setLoading(false);
    }
  };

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
        <span className="text-[#0F172A] font-medium">Add Employee</span>
      </nav>

      <div>
        <h1 className="text-2xl font-semibold text-[#0F172A]">Add Employee</h1>
        <p className="text-sm text-[#475569] mt-1">
          Create a new team member profile and sign-in credentials.
        </p>
      </div>

      <div className="z-panel overflow-hidden">
        <div className="px-6 py-4 bg-[#F1F5F9] border-b border-[#E2E8F0]">
          <h2 className="text-base font-semibold text-[#0F172A]">
            Employee Details
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6" noValidate>
          {errors.submit && (
            <div
              role="alert"
              className="bg-[#FEF2F2] border border-[#FECACA] rounded-lg p-3.5 text-sm text-[#B91C1C]"
            >
              {errors.submit}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label htmlFor="add-emp-name" className="z-label">
                Full name <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                id="add-emp-name"
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Full name"
                className={`z-input ${errors.name ? "border-[#DC2626]" : ""}`}
              />
              {errors.name && (
                <p className="mt-1.5 text-xs text-[#B91C1C]">{errors.name}</p>
              )}
            </div>

            <div>
              <label htmlFor="add-emp-email" className="z-label">
                Work email <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                id="add-emp-email"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="name@organization.com"
                className={`z-input ${errors.email ? "border-[#DC2626]" : ""}`}
              />
              {errors.email && (
                <p className="mt-1.5 text-xs text-[#B91C1C]">{errors.email}</p>
              )}
            </div>

            <div>
              <label htmlFor="add-emp-dept" className="z-label">
                Department <span className="text-[#B91C1C]">*</span>
              </label>
              <select
                id="add-emp-dept"
                name="department"
                value={formData.department}
                onChange={handleChange}
                className={`z-input ${errors.department ? "border-[#DC2626]" : ""}`}
              >
                <option value="">Select department</option>
                <option value="Engineering">Engineering</option>
                <option value="Marketing">Marketing</option>
                <option value="Sales">Sales</option>
                <option value="HR">Human Resources</option>
                <option value="Finance">Finance</option>
                <option value="Operations">Operations</option>
                <option value="Others">Other (specify)</option>
              </select>
              {errors.department && (
                <p className="mt-1.5 text-xs text-[#B91C1C]">{errors.department}</p>
              )}

              {formData.department === "Others" && (
                <div className="mt-3">
                  <label htmlFor="add-emp-custom-dept" className="z-label">
                    Department name <span className="text-[#B91C1C]">*</span>
                  </label>
                  <input
                    id="add-emp-custom-dept"
                    type="text"
                    name="customDepartment"
                    value={formData.customDepartment}
                    onChange={handleChange}
                    placeholder="Enter department name"
                    className={`z-input ${errors.customDepartment ? "border-[#DC2626]" : ""}`}
                  />
                  {errors.customDepartment && (
                    <p className="mt-1.5 text-xs text-[#B91C1C]">
                      {errors.customDepartment}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div>
              <label htmlFor="add-emp-role" className="z-label">
                Role / Title <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                id="add-emp-role"
                type="text"
                name="role"
                value={formData.role}
                onChange={handleChange}
                placeholder="e.g., Product Designer"
                className={`z-input ${errors.role ? "border-[#DC2626]" : ""}`}
              />
              {errors.role && (
                <p className="mt-1.5 text-xs text-[#B91C1C]">{errors.role}</p>
              )}
            </div>

            <div>
              <label htmlFor="add-emp-password" className="z-label">
                Initial password <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                id="add-emp-password"
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Minimum 6 characters"
                className={`z-input ${errors.password ? "border-[#DC2626]" : ""}`}
              />
              {errors.password && (
                <p className="mt-1.5 text-xs text-[#B91C1C]">{errors.password}</p>
              )}
            </div>

            <div>
              <label htmlFor="add-emp-skills" className="z-label">
                Skills (comma-separated)
              </label>
              <input
                id="add-emp-skills"
                type="text"
                name="skills"
                value={formData.skills}
                onChange={handleChange}
                placeholder="e.g., Operations, Communication"
                className="z-input"
              />
            </div>
          </div>

          <div className="pt-5 border-t border-[#E2E8F0] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate("/admin/employees")}
              disabled={loading}
              className="z-btn z-btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={loading} className="z-btn z-btn-primary">
              {loading ? "Adding..." : "Add Employee"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddEmployee;
