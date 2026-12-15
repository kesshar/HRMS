import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API, { resolveAssetUrl } from "../services/api";

function EmployeeProfile() {
  const [profile, setProfile] = useState(null);
  const token = localStorage.getItem("employeeToken");
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await API.get("/employee-auth/profile", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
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
          Authorization: `Bearer ${token}`,
        },
      });

      alert("Profile picture updated.");
      fetchProfile();
    } catch (err) {
      console.error("Upload error:", err);
      alert(err.response?.data?.message || "Failed to upload image");
    } finally {
      setUploading(false);
    }
  };

  if (!profile) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        {error ? (
          <p className="text-sm text-[#B91C1C]">{error}</p>
        ) : (
          <p className="text-sm text-[#475569]">Loading profile...</p>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="pb-5 border-b border-[#E2E8F0]">
        <h1 className="text-2xl font-semibold text-[#0F172A]">My Profile</h1>
        <p className="text-sm text-[#475569] mt-1">
          Your employee record, department, and skills.
        </p>
      </div>

      <section className="z-panel p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-[#E2E8F0]">
          {profile.profilePic ? (
            <img
              src={resolveAssetUrl(profile.profilePic)}
              alt={profile.name}
              className="w-20 h-20 rounded-full object-cover border border-[#CBD5E1] flex-shrink-0"
            />
          ) : (
            <div className="w-20 h-20 rounded-full bg-[#1D4ED8] text-white flex items-center justify-center text-2xl font-semibold flex-shrink-0">
              {profile.name?.charAt(0)?.toUpperCase() || "?"}
            </div>
          )}

          <div className="flex-1 min-w-0">
            <h2 className="text-xl font-semibold text-[#0F172A] truncate">
              {profile.name}
            </h2>
            <p className="text-sm text-[#1D4ED8] mt-0.5">{profile.email}</p>
            <p className="text-xs text-[#475569] mt-1">
              {profile.department} {profile.role ? `· ${profile.role}` : ""}
            </p>
          </div>

          <div>
            <label
              htmlFor="profile-pic-upload"
              className="z-btn z-btn-secondary cursor-pointer"
            >
              {uploading ? "Uploading..." : "Update photo"}
            </label>
            <input
              id="profile-pic-upload"
              type="file"
              className="sr-only"
              accept="image/*"
              onChange={(e) => {
                if (e.target.files[0]) handleUpload(e.target.files[0]);
              }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg sm:col-span-2">
            <h3 className="text-xs font-semibold text-[#475569] mb-2">Skills</h3>
            {profile.skills && profile.skills.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {profile.skills.map((skill, index) => (
                  <span key={index} className="z-badge z-badge-info">
                    {skill}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#475569]">No skills listed.</p>
            )}
          </div>

          <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
            <h3 className="text-xs font-semibold text-[#475569] mb-1">
              Account Status
            </h3>
            <span
              className={
                profile.isActive ? "z-badge z-badge-success" : "z-badge z-badge-error"
              }
            >
              {profile.isActive ? "Active" : "Inactive"}
            </span>
          </div>

          <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
            <h3 className="text-xs font-semibold text-[#475569] mb-1">
              Member Since
            </h3>
            <p className="text-sm font-medium text-[#0F172A] tabular-nums">
              {new Date(profile.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

export default EmployeeProfile;
