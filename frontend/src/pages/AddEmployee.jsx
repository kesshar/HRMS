import { useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import PageHeader from "../components/PageHeader";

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
    setFormData({
      ...formData,
      [name]: value,
    });
    if (errors[name]) {
      setErrors({
        ...errors,
        [name]: "",
      });
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = "Name is required";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = "Email is invalid";
    }

    if (!formData.department.trim()) {
      newErrors.department = "Department is required";
    } else if (formData.department === "Others" && !formData.customDepartment.trim()) {
      newErrors.customDepartment = "Please specify the department name";
    }

    if (!formData.role.trim()) {
      newErrors.role = "Role is required";
    }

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
          ? formData.skills.split(",").map((skill) => skill.trim()).filter(Boolean)
          : [],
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
      setErrors({
        submit: errorMessage,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow="People / Directory"
        title="Add Employee"
        description="Provision a new employee account inside your organization workspace."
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
        <form onSubmit={handleSubmit} className="divide-y divide-[#ECECE8]">
          {errors.submit && (
            <div className="bg-[#FEF2F2] px-6 py-3 text-sm text-[#991B1B]" role="alert">
              {errors.submit}
            </div>
          )}

          <div className="space-y-4 p-6">
            <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-[#5D6775]">
              1. Identity & Contact
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="add-name" className="z-label">
                  Full Name <span className="text-[#991B1B]">*</span>
                </label>
                <input
                  id="add-name"
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Full name"
                  className={`z-input ${errors.name ? "border-[#DC2626]" : ""}`}
                />
                {errors.name && (
                  <p className="mt-1 text-xs text-[#991B1B]">{errors.name}</p>
                )}
              </div>

              <div>
                <label htmlFor="add-email" className="z-label">
                  Work Email <span className="text-[#991B1B]">*</span>
                </label>
                <input
                  id="add-email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="employee@company.com"
                  className={`z-input ${errors.email ? "border-[#DC2626]" : ""}`}
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-[#991B1B]">{errors.email}</p>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-4 p-6">
            <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-[#5D6775]">
              2. Department & Role
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="add-dept" className="z-label">
                  Department <span className="text-[#991B1B]">*</span>
                </label>
                <select
                  id="add-dept"
                  name="department"
                  value={formData.department}
                  onChange={handleChange}
                  className={`z-select ${errors.department ? "border-[#DC2626]" : ""}`}
                >
                  <option value="">Select department</option>
                  <option value="Engineering">Engineering</option>
                  <option value="Marketing">Marketing</option>
                  <option value="Sales">Sales</option>
                  <option value="HR">Human Resources</option>
                  <option value="Finance">Finance</option>
                  <option value="Operations">Operations</option>
                  <option value="Others">Others (Enter manually)</option>
                </select>
                {errors.department && (
                  <p className="mt-1 text-xs text-[#991B1B]">{errors.department}</p>
                )}

                {formData.department === "Others" && (
                  <div className="mt-3">
                    <label htmlFor="add-custom-dept" className="z-label">
                      Custom Department <span className="text-[#991B1B]">*</span>
                    </label>
                    <input
                      id="add-custom-dept"
                      type="text"
                      name="customDepartment"
                      value={formData.customDepartment}
                      onChange={handleChange}
                      placeholder="Enter department name"
                      className={`z-input ${errors.customDepartment ? "border-[#DC2626]" : ""}`}
                    />
                    {errors.customDepartment && (
                      <p className="mt-1 text-xs text-[#991B1B]">{errors.customDepartment}</p>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="add-role" className="z-label">
                  Role / Title <span className="text-[#991B1B]">*</span>
                </label>
                <input
                  id="add-role"
                  type="text"
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  placeholder="e.g., Software Engineer"
                  className={`z-input ${errors.role ? "border-[#DC2626]" : ""}`}
                />
                {errors.role && (
                  <p className="mt-1 text-xs text-[#991B1B]">{errors.role}</p>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-4 p-6">
            <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-[#5D6775]">
              3. Credentials & Skills
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="add-password" className="z-label">
                  Initial Password <span className="text-[#991B1B]">*</span>
                </label>
                <input
                  id="add-password"
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Minimum 6 characters"
                  className={`z-input ${errors.password ? "border-[#DC2626]" : ""}`}
                />
                {errors.password && (
                  <p className="mt-1 text-xs text-[#991B1B]">{errors.password}</p>
                )}
              </div>

              <div>
                <label htmlFor="add-skills" className="z-label">
                  Skills (comma-separated)
                </label>
                <input
                  id="add-skills"
                  type="text"
                  name="skills"
                  value={formData.skills}
                  onChange={handleChange}
                  placeholder="React, Node.js, SQL"
                  className="z-input"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 bg-[#F7F7F5] px-6 py-4">
            <button
              type="button"
              onClick={() => navigate("/admin/employees")}
              disabled={loading}
              className="z-btn z-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="z-btn z-btn-primary"
            >
              {loading ? "Saving..." : "Add Employee"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddEmployee;
