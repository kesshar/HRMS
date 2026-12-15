import { useState, useEffect, useRef } from "react";
import API from "../services/api";

function getStatusBadgeClass(status) {
  if (status === "Completed") return "z-badge z-badge-success";
  if (status === "Submitted") return "z-badge z-badge-warn";
  if (status === "In Progress") return "z-badge z-badge-info";
  return "z-badge z-badge-neutral";
}

export default function EmployeeGroups() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [activeGroupTasks, setActiveGroupTasks] = useState([]);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [taskToUpdate, setTaskToUpdate] = useState(null);
  const [updateForm, setUpdateForm] = useState({
    status: "",
    proofType: "none",
    proofContent: "",
  });

  const fileInputRef = useRef(null);

  const [currentUserId] = useState(() => {
    let uid = localStorage.getItem("userId");
    if (!uid) {
      const token =
        localStorage.getItem("token") || localStorage.getItem("employeeToken");
      if (token) {
        try {
          const payload = JSON.parse(atob(token.split(".")[1]));
          uid = payload.id || payload.userId;
        } catch {
          // ignore
        }
      }
    }
    return uid || "";
  });

  useEffect(() => {
    fetchGroups();
  }, []);

  const fetchGroups = async () => {
    try {
      setLoading(true);
      const res = await API.get("/groups");
      setGroups(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Failed to load groups:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchTasks = async (group) => {
    setSelectedGroup(group);
    try {
      const res = await API.get(`/groups/${group._id}/tasks`);
      setActiveGroupTasks(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Failed to load tasks:", err);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () =>
      setUpdateForm((f) => ({
        ...f,
        proofContent: reader.result,
        proofType: "image",
      }));
    reader.readAsDataURL(file);
  };

  const handleUpdateTask = async (e) => {
    e.preventDefault();
    try {
      await API.patch(`/groups/task/${taskToUpdate._id}/status`, updateForm);
      setShowUpdateModal(false);
      fetchTasks(selectedGroup);
    } catch (err) {
      console.error("Update task error:", err);
      alert(
        err.response?.data?.message ||
          "Error updating task. Please check your permissions or file size."
      );
    }
  };

  const openUpdateModal = (task) => {
    setTaskToUpdate(task);
    setUpdateForm({
      status: task.status === "Pending" ? "In Progress" : task.status,
      proofType: task.proofType || "none",
      proofContent: task.proofContent || "",
    });
    setShowUpdateModal(true);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="pb-5 border-b border-[#E2E8F0]">
        <h1 className="text-2xl font-semibold text-[#0F172A]">Team Projects</h1>
        <p className="text-sm text-[#475569] mt-1">
          Shared group projects, assigned milestones, and deliverable updates.
        </p>
      </div>

      {loading ? (
        <div className="min-h-[40vh] flex items-center justify-center">
          <p className="text-sm text-[#475569]">Loading team projects...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Group List */}
          <div className="lg:col-span-1 space-y-3">
            {groups.length === 0 ? (
              <div className="z-panel p-6 text-center text-sm text-[#475569]">
                You are not assigned to any team projects yet.
              </div>
            ) : (
              groups.map((group) => {
                const isLeader =
                  group.leaderId?._id === currentUserId ||
                  group.leaderId === currentUserId;
                const active = selectedGroup?._id === group._id;

                return (
                  <button
                    key={group._id}
                    type="button"
                    onClick={() => fetchTasks(group)}
                    className={`w-full text-left p-4 rounded-lg border transition-colors ${
                      active
                        ? "border-[#1D4ED8] bg-[#EFF6FF]"
                        : "border-[#E2E8F0] bg-white hover:bg-[#F8FAFC]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-sm font-semibold text-[#0F172A]">
                        {group.name}
                      </h2>
                      {isLeader && (
                        <span className="z-badge z-badge-info flex-shrink-0">
                          Project lead
                        </span>
                      )}
                    </div>
                    {group.description && (
                      <p className="text-xs text-[#475569] line-clamp-2 mt-1">
                        {group.description}
                      </p>
                    )}
                    <div className="mt-3 pt-2.5 border-t border-[#E2E8F0] flex justify-between items-center text-xs text-[#475569]">
                      <span>
                        Due{" "}
                        {new Date(group.deadline).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                      <span className="tabular-nums">{group.members.length} members</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Detail + Tasks */}
          <div className="lg:col-span-2">
            {selectedGroup ? (
              <section className="z-panel overflow-hidden">
                <div className="px-6 py-4 bg-[#F1F5F9] border-b border-[#E2E8F0]">
                  <h2 className="text-base font-semibold text-[#0F172A]">
                    {selectedGroup.name}
                  </h2>
                  {selectedGroup.description && (
                    <p className="text-xs text-[#475569] mt-1">
                      {selectedGroup.description}
                    </p>
                  )}
                  <p className="text-xs text-[#475569] mt-2">
                    Project lead:{" "}
                    <span className="font-medium text-[#1D4ED8]">
                      {selectedGroup.leaderId?.name || "Unassigned"}
                    </span>
                  </p>
                </div>

                <div className="p-6">
                  {activeGroupTasks.length === 0 ? (
                    <p className="text-sm text-[#475569] text-center py-8">
                      No tasks assigned to this project yet.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {activeGroupTasks.map((task) => {
                        const isLeader =
                          selectedGroup.leaderId?._id === currentUserId ||
                          selectedGroup.leaderId === currentUserId;

                        return (
                          <div
                            key={task._id}
                            className="border border-[#E2E8F0] rounded-lg p-4 bg-[#F8FAFC]"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <h3 className="text-sm font-semibold text-[#0F172A]">
                                  {task.title}
                                </h3>
                                {task.description && (
                                  <p className="text-xs text-[#475569] mt-1">
                                    {task.description}
                                  </p>
                                )}
                              </div>
                              <span className={getStatusBadgeClass(task.status)}>
                                {task.status}
                              </span>
                            </div>

                            {task.deadline && (
                              <p className="text-xs text-[#475569] mt-2 tabular-nums">
                                Due{" "}
                                {new Date(task.deadline).toLocaleDateString(
                                  undefined,
                                  { month: "short", day: "numeric" }
                                )}
                              </p>
                            )}

                            {task.hrFeedback && (
                              <div className="mt-3 p-2.5 rounded bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                                <strong>Review feedback:</strong> {task.hrFeedback}
                              </div>
                            )}

                            <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
                              {isLeader ? (
                                <button
                                  type="button"
                                  className="z-btn z-btn-secondary min-h-[36px] text-xs"
                                  onClick={() => openUpdateModal(task)}
                                  disabled={task.status === "Completed"}
                                >
                                  {task.status === "Completed"
                                    ? "Completed"
                                    : "Update status"}
                                </button>
                              ) : (
                                <span className="text-xs text-[#475569]">
                                  Status updates are managed by the project lead.
                                </span>
                              )}

                              {task.proofType !== "none" && task.proofContent && (
                                <span className="z-badge z-badge-success">
                                  Deliverable attached
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>
            ) : (
              <div className="z-panel p-12 text-center text-sm text-[#475569]">
                Select a team project to view assigned tasks and updates.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Update Modal */}
      {showUpdateModal && taskToUpdate && (
        <div
          className="fixed inset-0 bg-[#0F172A]/45 flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="emp-group-update-title"
        >
          <div className="bg-white border border-[#E2E8F0] rounded-lg w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 bg-[#F1F5F9] border-b border-[#E2E8F0]">
              <h2 id="emp-group-update-title" className="text-base font-semibold text-[#0F172A]">
                Update Task Status
              </h2>
              <p className="text-xs text-[#475569] mt-0.5">{taskToUpdate.title}</p>
            </div>

            <form id="updateTaskForm" onSubmit={handleUpdateTask} className="p-6 space-y-4">
              <div>
                <label htmlFor="eg-status" className="z-label">
                  Status
                </label>
                <select
                  id="eg-status"
                  required
                  className="z-input"
                  value={updateForm.status}
                  onChange={(e) =>
                    setUpdateForm({ ...updateForm, status: e.target.value })
                  }
                >
                  <option value="Pending" disabled>
                    Pending
                  </option>
                  <option value="In Progress">In Progress</option>
                  <option value="Submitted">Submit for review</option>
                </select>
              </div>

              {updateForm.status === "Submitted" && (
                <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg space-y-3">
                  <div>
                    <label htmlFor="eg-proof-type" className="z-label">
                      Attachment type
                    </label>
                    <select
                      id="eg-proof-type"
                      required
                      className="z-input"
                      value={updateForm.proofType}
                      onChange={(e) =>
                        setUpdateForm({
                          ...updateForm,
                          proofType: e.target.value,
                          proofContent: "",
                        })
                      }
                    >
                      <option value="none">No attachment</option>
                      <option value="url">Link / URL</option>
                      <option value="text">Summary notes</option>
                      <option value="image">Image attachment</option>
                    </select>
                  </div>

                  {updateForm.proofType === "url" && (
                    <div>
                      <label htmlFor="eg-proof-url" className="z-label">
                        Document URL
                      </label>
                      <input
                        id="eg-proof-url"
                        type="url"
                        required
                        placeholder="https://example.com/document"
                        className="z-input"
                        value={updateForm.proofContent}
                        onChange={(e) =>
                          setUpdateForm({ ...updateForm, proofContent: e.target.value })
                        }
                      />
                    </div>
                  )}

                  {updateForm.proofType === "text" && (
                    <div>
                      <label htmlFor="eg-proof-text" className="z-label">
                        Summary notes
                      </label>
                      <textarea
                        id="eg-proof-text"
                        required
                        placeholder="Share a summary of the completed work..."
                        className="z-input min-h-[84px]"
                        rows={3}
                        value={updateForm.proofContent}
                        onChange={(e) =>
                          setUpdateForm({ ...updateForm, proofContent: e.target.value })
                        }
                      />
                    </div>
                  )}

                  {updateForm.proofType === "image" && (
                    <div>
                      <label htmlFor="eg-proof-img" className="z-label">
                        Upload image
                      </label>
                      <input
                        id="eg-proof-img"
                        type="file"
                        accept="image/*"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        className="z-input py-2"
                      />
                      {updateForm.proofContent && (
                        <div className="mt-2 flex items-center gap-3">
                          <img
                            src={updateForm.proofContent}
                            alt="Upload preview"
                            className="h-16 rounded border border-[#E2E8F0]"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setUpdateForm({ ...updateForm, proofContent: "" });
                              if (fileInputRef.current) fileInputRef.current.value = "";
                            }}
                            className="text-xs text-[#B91C1C] font-medium"
                          >
                            Remove
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setShowUpdateModal(false)}
                  className="z-btn z-btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="z-btn z-btn-primary">
                  Save Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
