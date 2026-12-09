import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API, { resolveAssetUrl } from "../services/api";
import PageHeader from "../components/PageHeader";

function EmployeeProfile() {
  const [profile, setProfile] = useState(null);
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await API.get("/employee-auth/profile");
      setProfile(res.data);
    } catch (err) {
      console.error("Profile fetch error:", err.response || err.message || err);
      setError(err.response?.data?.error || "Failed to load profile");
      if (err.response?.status === 401) {
        localStorage.removeItem("employeeToken");
        navigate("/");
      }
    }
  };

  const handleUpload = async (file) => {
    try {
      setUploading(true);
      const formData = new FormData();
      formData.append("profilePic", file);

      await API.post("/auth/upload-profile-pic", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      await fetchProfile();
    } catch (err) {
      console.error("Upload error:", err);
      alert(err.response?.data?.message || "Failed to upload image");
    } finally {
      setUploading(false);
    }
  };

  if (!profile) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        {error ? (
          <p className="text-sm text-[#991B1B]">{error}</p>
        ) : (
          <div className="text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#E2E3DE] border-t-[#0F4C45]" />
            <p className="mt-3 text-sm text-[#4A5562]">Loading profile...</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow="Account"
        title="My Profile"
        description="Your employment record, department assignment, and profile photo."
      />

      <div className="z-panel overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-[#E2E3DE] bg-[#F1F1EE] p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="relative">
              {profile.profilePic ? (
                <img
                  src={resolveAssetUrl(profile.profilePic)}
                  alt={profile.name}
                  className="h-16 w-16 rounded-full border border-[#C9CBC4] object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#0F4C45] text-xl font-semibold text-white">
                  {profile.name?.charAt(0)?.toUpperCase() || "?"}
                </div>
              )}
            </div>
            <div>
              <h2 className="font-heading text-xl font-semibold text-[#14191F]">
                {profile.name}
              </h2>
              <p className="text-sm text-[#4A5562]">{profile.email}</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span className="z-badge">{profile.department}</span>
                <span className={`z-badge ${profile.isActive ? "z-badge-success" : "z-badge-danger"}`}>
                  {profile.isActive ? "Active" : "Inactive"}
                </span>
              </div>
            </div>
          </div>

          <label className="z-btn z-btn-secondary z-btn-sm cursor-pointer">
            <input
              type="file"
              className="hidden"
              accept="image/*"
              disabled={uploading}
              onChange={(e) => {
                if (e.target.files?.[0]) handleUpload(e.target.files[0]);
              }}
            />
            {uploading ? "Uploading..." : "Change Photo"}
          </label>
        </div>

        <dl className="grid grid-cols-1 divide-y divide-[#ECECE8] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          <div className="p-6">
            <dt className="text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
              Role & Department
            </dt>
            <dd className="mt-2 text-sm text-[#14191F]">
              <p className="font-medium">{profile.role || "Employee"}</p>
              <p className="mt-0.5 text-[#4A5562]">{profile.department}</p>
            </dd>
          </div>

          <div className="p-6">
            <dt className="text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
              Joined On
            </dt>
            <dd className="mt-2 font-mono text-sm text-[#14191F]">
              {new Date(profile.createdAt).toLocaleDateString()}
            </dd>
          </div>
        </dl>

        <div className="border-t border-[#ECECE8] p-6">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
            Skills & Expertise
          </h3>
          {profile.skills && profile.skills.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {profile.skills.map((skill, index) => (
                <span key={index} className="z-badge z-badge-brand">
                  {skill}
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-[#5D6775]">No skills recorded.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default EmployeeProfile;
