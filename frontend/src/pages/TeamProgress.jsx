import { useState, useEffect } from "react";
import API from "../services/api";
import PageHeader from "../components/PageHeader";

export default function TeamProgress() {
  const [groups, setGroups] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [showAssignTask, setShowAssignTask] = useState(false);
  const [showReviewTask, setShowReviewTask] = useState(false);
  const [selectedGroupId, setSelectedGroupId] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);
  const [activeGroupTasks, setActiveGroupTasks] = useState([]);

  const [groupForm, setGroupForm] = useState({
    name: "",
    description: "",
    deadline: "",
    members: [],
    leaderId: "",
  });

  const [taskForm, setTaskForm] = useState({
    title: "",
    description: "",
    deadline: "",
  });

  const [reviewForm, setReviewForm] = useState({
    action: "",
    hrFeedback: "",
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [groupsRes, employeesRes] = await Promise.all([
        API.get("/groups"),
        API.get("/employees"),
      ]);
      setGroups(groupsRes.data || []);
      setEmployees(
        Array.isArray(employeesRes.data)
          ? employeesRes.data
          : employeesRes.data.employees || []
      );
    } catch (error) {
      console.error("Failed to load team data:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchGroupTasks = async (groupId) => {
    try {
      const res = await API.get(`/groups/${groupId}/tasks`);
      setActiveGroupTasks(res.data || []);
    } catch (error) {
      console.error("Failed to load tasks:", error);
    }
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    try {
      await API.post("/groups/project", groupForm);
      setShowCreateGroup(false);
      setGroupForm({ name: "", description: "", deadline: "", members: [], leaderId: "" });
      fetchData();
    } catch {
      alert("Error creating group");
    }
  };

  const handleAssignTask = async (e) => {
    e.preventDefault();
    try {
      await API.post("/groups/task", { ...taskForm, groupId: selectedGroupId });
      setShowAssignTask(false);
      setTaskForm({ title: "", description: "", deadline: "" });
      fetchGroupTasks(selectedGroupId);
    } catch {
      alert("Error assigning task");
    }
  };

  const handleReviewTask = async (e) => {
    e.preventDefault();
    try {
      await API.patch(`/groups/task/${selectedTask._id}/review`, reviewForm);
      setShowReviewTask(false);
      setReviewForm({ action: "", hrFeedback: "" });
      fetchGroupTasks(selectedGroupId);
    } catch {
      alert("Error submitting review");
    }
  };

  const badgeClass = (status) => {
    if (status === "Completed") return "z-badge z-badge-success";
    if (status === "Submitted") return "z-badge z-badge-warning";
    if (status === "In Progress") return "z-badge z-badge-info";
    return "z-badge";
  };

  return (
    <div>
      <PageHeader
        eyebrow="Operations"
        title="Team Progress"
        description="Coordinate group projects, assign milestones, and review submitted proof."
        actions={
          <button
            type="button"
            onClick={() => setShowCreateGroup(true)}
            className="z-btn z-btn-primary z-btn-sm"
          >
            + Create Group Project
          </button>
        }
      />

      {loading ? (
        <div className="flex min-h-[40vh] items-center justify-center">
          <p className="text-sm text-[#4A5562]">Loading group projects...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Groups List */}
          <div className="space-y-3 lg:col-span-4">
            {groups.length === 0 ? (
              <div className="z-panel p-6 text-center text-sm text-[#5D6775]">
                No group projects created yet.
              </div>
            ) : (
              groups.map((group) => {
                const active = selectedGroupId === group._id;
                return (
                  <button
                    key={group._id}
                    type="button"
                    onClick={() => {
                      setSelectedGroupId(group._id);
                      fetchGroupTasks(group._id);
                    }}
                    className={`w-full rounded-lg border p-4 text-left transition-colors ${
                      active
                        ? "border-[#0F4C45] bg-[#EAF3F1]"
                        : "border-[#E2E3DE] bg-white hover:border-[#C9CBC4]"
                    }`}
                  >
                    <p className="font-heading text-sm font-semibold text-[#14191F]">
                      {group.name}
                    </p>
                    {group.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-[#4A5562]">
                        {group.description}
                      </p>
                    )}
                    <div className="mt-3 flex items-center justify-between border-t border-[#ECECE8] pt-2 text-xs text-[#5D6775]">
                      <span>Leader: {group.leaderId?.name || "N/A"}</span>
                      <span>{group.members.length} members</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Group Tasks & Review */}
          <div className="lg:col-span-8">
            {selectedGroupId ? (
              <div className="z-panel p-6">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#ECECE8] pb-4">
                  <h2 className="font-heading text-base font-semibold text-[#14191F]">
                    Group Tasks
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowAssignTask(true)}
                    className="z-btn z-btn-secondary z-btn-sm"
                  >
                    + Assign Group Task
                  </button>
                </div>

                {activeGroupTasks.length === 0 ? (
                  <p className="py-10 text-center text-sm text-[#5D6775]">
                    No tasks assigned to this group yet.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {activeGroupTasks.map((task) => (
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
                          <span className={badgeClass(task.status)}>{task.status}</span>
                        </div>

                        {task.status === "Submitted" && (
                          <div className="mt-4 border-t border-[#E2E3DE] pt-3">
                            <p className="text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
                              Submitted Proof
                            </p>
                            <div className="mt-2">
                              {task.proofType === "url" ? (
                                <a
                                  href={task.proofContent}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-sm font-medium text-[#0F4C45] underline"
                                >
                                  Open Submitted Link
                                </a>
                              ) : task.proofType === "image" ? (
                                <img
                                  src={task.proofContent}
                                  alt="Submitted proof"
                                  className="max-h-40 rounded border border-[#E2E3DE] object-contain"
                                />
                              ) : (
                                <p className="rounded border border-[#E2E3DE] bg-white p-2.5 text-sm text-[#14191F]">
                                  {task.proofContent}
                                </p>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                setSelectedTask(task);
                                setShowReviewTask(true);
                              }}
                              className="z-btn z-btn-primary z-btn-sm mt-3"
                            >
                              Review Submission
                            </button>
                          </div>
                        )}

                        {task.hrFeedback && (
                          <div className="mt-3 rounded border border-[#F8C4C4] bg-[#FEF2F2] p-2.5 text-xs text-[#991B1B]">
                            <strong>HR Feedback:</strong> {task.hrFeedback}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="z-panel p-12 text-center text-sm text-[#5D6775]">
                Select a group project on the left to view tasks and review submissions.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create Group Modal */}
      {showCreateGroup && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14191F]/45 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCreateGroup(false);
          }}
        >
          <div className="z-panel max-h-[90vh] w-full max-w-md overflow-y-auto p-6">
            <h2 className="font-heading text-lg font-semibold text-[#14191F]">
              Create Group Project
            </h2>
            <form onSubmit={handleCreateGroup} className="mt-4 space-y-4">
              <div>
                <label className="z-label">Project Name</label>
                <input
                  required
                  type="text"
                  className="z-input"
                  value={groupForm.name}
                  onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })}
                />
              </div>
              <div>
                <label className="z-label">Description</label>
                <textarea
                  className="z-textarea"
                  rows={2}
                  value={groupForm.description}
                  onChange={(e) => setGroupForm({ ...groupForm, description: e.target.value })}
                />
              </div>
              <div>
                <label className="z-label">Deadline</label>
                <input
                  required
                  type="date"
                  className="z-input"
                  value={groupForm.deadline}
                  onChange={(e) => setGroupForm({ ...groupForm, deadline: e.target.value })}
                />
              </div>
              <div>
                <label className="z-label">Select Members (Ctrl/Cmd + click for multiple)</label>
                <select
                  multiple
                  className="z-select h-28"
                  onChange={(e) => {
                    const options = Array.from(e.target.selectedOptions, (o) => o.value);
                    setGroupForm({ ...groupForm, members: options });
                  }}
                >
                  {employees.map((emp) => (
                    <option key={emp._id} value={emp._id}>
                      {emp.name}
                    </option>
                  ))}
                </select>
              </div>
              {groupForm.members.length > 0 && (
                <div>
                  <label className="z-label">Assign Leader</label>
                  <select
                    required
                    className="z-select"
                    value={groupForm.leaderId}
                    onChange={(e) => setGroupForm({ ...groupForm, leaderId: e.target.value })}
                  >
                    <option value="">Select a leader</option>
                    {employees
                      .filter((emp) => groupForm.members.includes(emp._id))
                      .map((emp) => (
                        <option key={emp._id} value={emp._id}>
                          {emp.name}
                        </option>
                      ))}
                  </select>
                </div>
              )}
              <div className="flex justify-end gap-2 border-t border-[#ECECE8] pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateGroup(false)}
                  className="z-btn z-btn-secondary z-btn-sm"
                >
                  Cancel
                </button>
                <button type="submit" className="z-btn z-btn-primary z-btn-sm">
                  Create Group
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Task Modal */}
      {showAssignTask && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14191F]/45 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAssignTask(false);
          }}
        >
          <div className="z-panel w-full max-w-md p-6">
            <h2 className="font-heading text-lg font-semibold text-[#14191F]">
              Assign Task to Group
            </h2>
            <form onSubmit={handleAssignTask} className="mt-4 space-y-4">
              <div>
                <label className="z-label">Task Title</label>
                <input
                  required
                  type="text"
                  className="z-input"
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                />
              </div>
              <div>
                <label className="z-label">Task Description</label>
                <textarea
                  className="z-textarea"
                  rows={3}
                  value={taskForm.description}
                  onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                />
              </div>
              <div>
                <label className="z-label">Deadline (Optional)</label>
                <input
                  type="date"
                  className="z-input"
                  value={taskForm.deadline}
                  onChange={(e) => setTaskForm({ ...taskForm, deadline: e.target.value })}
                />
              </div>
              <div className="flex justify-end gap-2 border-t border-[#ECECE8] pt-4">
                <button
                  type="button"
                  onClick={() => setShowAssignTask(false)}
                  className="z-btn z-btn-secondary z-btn-sm"
                >
                  Cancel
                </button>
                <button type="submit" className="z-btn z-btn-primary z-btn-sm">
                  Assign Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Review Submission Modal */}
      {showReviewTask && selectedTask && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14191F]/45 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowReviewTask(false);
          }}
        >
          <div className="z-panel w-full max-w-md p-6">
            <h2 className="font-heading text-lg font-semibold text-[#14191F]">
              Review: {selectedTask.title}
            </h2>
            <form onSubmit={handleReviewTask} className="mt-4 space-y-4">
              <div>
                <label className="z-label">Decision</label>
                <select
                  required
                  className="z-select"
                  value={reviewForm.action}
                  onChange={(e) => setReviewForm({ ...reviewForm, action: e.target.value })}
                >
                  <option value="">Select action</option>
                  <option value="Accept">Accept (Mark Completed)</option>
                  <option value="Reject">Reject (Return to In Progress)</option>
                </select>
              </div>
              {reviewForm.action === "Reject" && (
                <div>
                  <label className="z-label text-[#991B1B]">
                    Rejection Feedback (Required)
                  </label>
                  <textarea
                    required
                    className="z-textarea border-[#F8C4C4]"
                    rows={3}
                    value={reviewForm.hrFeedback}
                    onChange={(e) => setReviewForm({ ...reviewForm, hrFeedback: e.target.value })}
                  />
                </div>
              )}
              {reviewForm.action === "Accept" && (
                <div>
                  <label className="z-label">Feedback (Optional)</label>
                  <textarea
                    className="z-textarea"
                    rows={2}
                    value={reviewForm.hrFeedback}
                    onChange={(e) => setReviewForm({ ...reviewForm, hrFeedback: e.target.value })}
                  />
                </div>
              )}
              <div className="flex justify-end gap-2 border-t border-[#ECECE8] pt-4">
                <button
                  type="button"
                  onClick={() => setShowReviewTask(false)}
                  className="z-btn z-btn-secondary z-btn-sm"
                >
                  Cancel
                </button>
                <button type="submit" className="z-btn z-btn-primary z-btn-sm">
                  Submit Decision
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
