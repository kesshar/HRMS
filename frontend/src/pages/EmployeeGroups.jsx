import { useState, useEffect, useRef } from "react";
import API from "../services/api";
import PageHeader from "../components/PageHeader";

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
          uid = "";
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
      setGroups(res.data || []);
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
      setActiveGroupTasks(res.data || []);
    } catch (err) {
      console.error("Failed to load tasks:", err);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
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
          "Error updating task. The file may be too large or you lack permissions."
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

  const statusBadgeClass = (status) => {
    if (status === "Completed") return "z-badge z-badge-success";
    if (status === "Submitted") return "z-badge z-badge-warning";
    if (status === "In Progress") return "z-badge z-badge-info";
    return "z-badge";
  };

  return (
    <div>
      <PageHeader
        eyebrow="Workspace"
        title="Group Projects"
        description="Collaborate on team milestones and submit deliverable proof for HR review."
      />

      {loading ? (
        <div className="flex min-h-[40vh] items-center justify-center">
          <p className="text-sm text-[#4A5562]">Loading your projects...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Group List */}
          <div className="space-y-3 lg:col-span-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
              Your Groups ({groups.length})
            </p>
            {groups.length === 0 ? (
              <div className="z-panel p-6 text-center text-sm text-[#5D6775]">
                You are not assigned to any group projects.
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
                    className={`w-full rounded-lg border p-4 text-left transition-colors ${
                      active
                        ? "border-[#0F4C45] bg-[#EAF3F1]"
                        : "border-[#E2E3DE] bg-white hover:border-[#C9CBC4]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-heading text-sm font-semibold text-[#14191F]">
                        {group.name}
                      </span>
                      {isLeader && (
                        <span className="z-badge z-badge-brand">Leader</span>
                      )}
                    </div>
                    {group.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-[#4A5562]">
                        {group.description}
                      </p>
                    )}
                    <div className="mt-3 flex items-center justify-between border-t border-[#ECECE8] pt-2 text-xs text-[#5D6775]">
                      <span>
                        Due{" "}
                        {new Date(group.deadline).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                      <span>{group.members.length} members</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Group Detail & Tasks */}
          <div className="lg:col-span-8">
            {selectedGroup ? (
              <div className="z-panel p-6">
                <div className="border-b border-[#ECECE8] pb-4">
                  <h2 className="font-heading text-lg font-semibold text-[#14191F]">
                    {selectedGroup.name}
                  </h2>
                  {selectedGroup.description && (
                    <p className="mt-1 text-sm text-[#4A5562]">
                      {selectedGroup.description}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-[#5D6775]">
                    Team leader:{" "}
                    <span className="font-medium text-[#14191F]">
                      {selectedGroup.leaderId?.name || "N/A"}
                    </span>
                  </p>
                </div>

                <div className="mt-5 space-y-3">
                  {activeGroupTasks.length === 0 ? (
                    <p className="py-10 text-center text-sm text-[#5D6775]">
                      No tasks assigned to this group yet.
                    </p>
                  ) : (
                    activeGroupTasks.map((task) => {
                      const isLeader =
                        selectedGroup.leaderId?._id === currentUserId ||
                        selectedGroup.leaderId === currentUserId;

                      return (
                        <div
                          key={task._id}
                          className="rounded-md border border-[#E2E3DE] bg-[#F7F7F5] p-4"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <h3 className="text-sm font-semibold text-[#14191F]">
                                {task.title}
                              </h3>
                              {task.description && (
                                <p className="mt-1 text-sm text-[#4A5562]">
                                  {task.description}
                                </p>
                              )}
                            </div>
                            <span className={statusBadgeClass(task.status)}>
                              {task.status}
                            </span>
                          </div>

                          {task.deadline && (
                            <p className="mt-2 font-mono text-xs text-[#5D6775]">
                              Due {new Date(task.deadline).toLocaleDateString()}
                            </p>
                          )}

                          {task.hrFeedback && (
                            <div className="mt-3 rounded border border-[#F3D999] bg-[#FEF9E7] p-3 text-xs text-[#854D0E]">
                              <strong>HR Review Feedback:</strong> {task.hrFeedback}
                            </div>
                          )}

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E3DE] pt-3">
                            {isLeader ? (
                              <button
                                type="button"
                                onClick={() => openUpdateModal(task)}
                                disabled={task.status === "Completed"}
                                className="z-btn z-btn-secondary z-btn-sm"
                              >
                                {task.status === "Completed"
                                  ? "Completed"
                                  : "Update Status & Proof"}
                              </button>
                            ) : (
                              <span className="text-xs text-[#5D6775]">
                                Only the group leader can submit deliverable proof.
                              </span>
                            )}

                            {task.proofType !== "none" && task.proofContent && (
                              <span className="z-badge z-badge-success">
                                Proof attached
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            ) : (
              <div className="z-panel p-12 text-center text-sm text-[#5D6775]">
                Select a project on the left to inspect tasks and submit deliverables.
              </div>
            )}
          </div>
        </div>
      )}

      {showUpdateModal && taskToUpdate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14191F]/45 p-4"
          onClick={() => setShowUpdateModal(false)}
        >
          <div
            className="z-panel max-h-[90vh] w-full max-w-md overflow-y-auto p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-heading text-lg font-semibold text-[#14191F]">
              Update Task Status
            </h2>
            <p className="mt-1 text-sm text-[#5D6775]">{taskToUpdate.title}</p>

            <form onSubmit={handleUpdateTask} className="mt-4 space-y-4">
              <div>
                <label className="z-label">Status</label>
                <select
                  required
                  className="z-select"
                  value={updateForm.status}
                  onChange={(e) =>
                    setUpdateForm({ ...updateForm, status: e.target.value })
                  }
                >
                  <option value="Pending" disabled>
                    Pending
                  </option>
                  <option value="In Progress">In Progress</option>
                  <option value="Submitted">Submitted (Send to HR for review)</option>
                </select>
              </div>

              {updateForm.status === "Submitted" && (
                <div className="space-y-3 rounded-md border border-[#E2E3DE] bg-[#F7F7F5] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
                    Proof of Completion
                  </p>
                  <div>
                    <label className="z-label">Format</label>
                    <select
                      required
                      className="z-select"
                      value={updateForm.proofType}
                      onChange={(e) =>
                        setUpdateForm({
                          ...updateForm,
                          proofType: e.target.value,
                          proofContent: "",
                        })
                      }
                    >
                      <option value="none">No proof required</option>
                      <option value="url">URL / link</option>
                      <option value="text">Text remarks</option>
                      <option value="image">Upload image</option>
                    </select>
                  </div>

                  {updateForm.proofType === "url" && (
                    <div>
                      <label className="z-label">Deliverable URL</label>
                      <input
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
                      <label className="z-label">Completion Remarks</label>
                      <textarea
                        required
                        placeholder="Explain completion details..."
                        className="z-textarea"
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
                      <label className="z-label">Image File</label>
                      <input
                        type="file"
                        accept="image/*"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        className="z-input"
                      />
                      {updateForm.proofContent && (
                        <div className="mt-2 flex items-start gap-2">
                          <img
                            src={updateForm.proofContent}
                            alt="Proof preview"
                            className="h-24 rounded border border-[#E2E3DE] object-contain"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setUpdateForm({ ...updateForm, proofContent: "" });
                              if (fileInputRef.current) fileInputRef.current.value = "";
                            }}
                            className="z-btn z-btn-ghost z-btn-sm text-[#991B1B]"
                          >
                            Remove
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-[#ECECE8] pt-4">
                <button
                  type="button"
                  onClick={() => setShowUpdateModal(false)}
                  className="z-btn z-btn-secondary z-btn-sm"
                >
                  Cancel
                </button>
                <button type="submit" className="z-btn z-btn-primary z-btn-sm">
                  Update Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
