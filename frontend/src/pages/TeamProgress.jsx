import { useState, useEffect } from "react";
import API from "../services/api";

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
      setGroups(Array.isArray(groupsRes.data) ? groupsRes.data : []);
      setEmployees(
        Array.isArray(employeesRes.data)
          ? employeesRes.data
          : employeesRes.data?.employees || []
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
      setActiveGroupTasks(Array.isArray(res.data) ? res.data : []);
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
      alert("Error creating project");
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

  const toggleMember = (empId) => {
    setGroupForm((prev) => {
      const exists = prev.members.includes(empId);
      const nextMembers = exists
        ? prev.members.filter((id) => id !== empId)
        : [...prev.members, empId];
      const nextLeader = nextMembers.includes(prev.leaderId) ? prev.leaderId : "";
      return { ...prev, members: nextMembers, leaderId: nextLeader };
    });
  };

  const getStatusClass = (status) => {
    if (status === "Completed") return "z-badge z-badge-success";
    if (status === "Submitted") return "z-badge z-badge-warn";
    if (status === "In Progress") return "z-badge z-badge-info";
    return "z-badge z-badge-neutral";
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A]">Team Projects</h1>
          <p className="text-sm text-[#475569] mt-1">
            Coordinate shared group projects and review completed deliverables.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreateGroup(true)}
          className="z-btn z-btn-primary self-start sm:self-auto"
        >
          + Create Project
        </button>
      </div>

      {loading ? (
        <div className="min-h-[40vh] flex items-center justify-center">
          <p className="text-sm text-[#475569]">Loading team projects...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Groups List */}
          <div className="lg:col-span-1 space-y-3">
            {groups.length === 0 ? (
              <div className="z-panel p-6 text-center text-sm text-[#475569]">
                No team projects created yet.
              </div>
            ) : (
              groups.map((group) => {
                const selected = selectedGroupId === group._id;
                return (
                  <button
                    key={group._id}
                    type="button"
                    onClick={() => {
                      setSelectedGroupId(group._id);
                      fetchGroupTasks(group._id);
                    }}
                    className={`w-full text-left p-4 rounded-lg border transition-colors ${
                      selected
                        ? "border-[#1D4ED8] bg-[#EFF6FF]"
                        : "border-[#E2E8F0] bg-white hover:bg-[#F8FAFC]"
                    }`}
                  >
                    <h2 className="font-semibold text-[#0F172A] text-sm">
                      {group.name}
                    </h2>
                    {group.description && (
                      <p className="text-xs text-[#475569] line-clamp-2 mt-1">
                        {group.description}
                      </p>
                    )}
                    <div className="mt-3 pt-2.5 border-t border-[#E2E8F0] flex justify-between items-center text-xs text-[#475569]">
                      <span>Lead: {group.leaderId?.name || "Unassigned"}</span>
                      <span className="tabular-nums">{group.members.length} members</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Group Tasks */}
          <div className="lg:col-span-2">
            {selectedGroupId ? (
              <section className="z-panel overflow-hidden">
                <div className="px-6 py-4 bg-[#F1F5F9] border-b border-[#E2E8F0] flex items-center justify-between gap-3">
                  <h2 className="text-base font-semibold text-[#0F172A]">
                    Project Tasks
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowAssignTask(true)}
                    className="z-btn z-btn-emerald min-h-[36px] text-xs"
                  >
                    + Assign Task
                  </button>
                </div>

                <div className="p-6">
                  {activeGroupTasks.length === 0 ? (
                    <p className="text-sm text-[#475569] text-center py-8">
                      No tasks assigned to this project yet.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {activeGroupTasks.map((task) => (
                        <div
                          key={task._id}
                          className="border border-[#E2E8F0] rounded-lg p-4 bg-[#F8FAFC]"
                        >
                          <div className="flex justify-between items-start gap-3">
                            <div>
                              <h3 className="font-semibold text-sm text-[#0F172A]">
                                {task.title}
                              </h3>
                              {task.description && (
                                <p className="text-xs text-[#475569] mt-1">
                                  {task.description}
                                </p>
                              )}
                            </div>
                            <span className={getStatusClass(task.status)}>
                              {task.status}
                            </span>
                          </div>

                          {task.status === "Submitted" && (
                            <div className="mt-4 pt-3 border-t border-[#E2E8F0] space-y-2.5">
                              <p className="text-xs font-semibold text-[#0F172A]">
                                Deliverable Submitted
                              </p>
                              {task.proofType === "url" ? (
                                <a
                                  href={task.proofContent}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-[#1D4ED8] hover:text-[#1E40AF] text-sm underline block"
                                >
                                  Open submitted link
                                </a>
                              ) : task.proofType === "image" ? (
                                <img
                                  src={task.proofContent}
                                  alt="Submitted work"
                                  className="h-32 object-contain rounded border border-[#E2E8F0] bg-white"
                                />
                              ) : task.proofContent ? (
                                <p className="text-sm text-[#1E293B] bg-white p-2.5 border border-[#E2E8F0] rounded">
                                  {task.proofContent}
                                </p>
                              ) : null}

                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedTask(task);
                                  setShowReviewTask(true);
                                }}
                                className="z-btn z-btn-primary text-xs min-h-[36px]"
                              >
                                Review Submission
                              </button>
                            </div>
                          )}

                          {task.hrFeedback && (
                            <div className="mt-3 text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] p-2.5 rounded">
                              <strong>Feedback:</strong> {task.hrFeedback}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            ) : (
              <div className="z-panel p-12 text-center text-sm text-[#475569]">
                Select a team project to view tasks and review deliverables.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create Project Modal */}
      {showCreateGroup && (
        <div
          className="fixed inset-0 bg-[#0F172A]/45 flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-project-title"
        >
          <div className="bg-white border border-[#E2E8F0] rounded-lg w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
            <h2 id="create-project-title" className="text-lg font-semibold text-[#0F172A] mb-4">
              Create Team Project
            </h2>
            <form onSubmit={handleCreateGroup} className="space-y-4">
              <div>
                <label htmlFor="grp-name" className="z-label">Project name</label>
                <input
                  id="grp-name"
                  required
                  type="text"
                  className="z-input"
                  value={groupForm.name}
                  onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor="grp-desc" className="z-label">Description</label>
                <textarea
                  id="grp-desc"
                  className="z-input min-h-[76px]"
                  rows={2}
                  value={groupForm.description}
                  onChange={(e) => setGroupForm({ ...groupForm, description: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor="grp-deadline" className="z-label">Target date</label>
                <input
                  id="grp-deadline"
                  required
                  type="date"
                  className="z-input"
                  value={groupForm.deadline}
                  onChange={(e) => setGroupForm({ ...groupForm, deadline: e.target.value })}
                />
              </div>
              <div>
                <span className="z-label">Select members</span>
                <div className="border border-[#CBD5E1] rounded-lg max-h-36 overflow-y-auto divide-y divide-[#E2E8F0]">
                  {employees.map((emp) => (
                    <label
                      key={emp._id}
                      className="flex items-center gap-2.5 px-3 py-2 text-sm text-[#1E293B] hover:bg-[#F8FAFC] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={groupForm.members.includes(emp._id)}
                        onChange={() => toggleMember(emp._id)}
                        className="w-4 h-4 accent-[#1D4ED8]"
                      />
                      <span>{emp.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              {groupForm.members.length > 0 && (
                <div>
                  <label htmlFor="grp-leader" className="z-label">Project lead</label>
                  <select
                    id="grp-leader"
                    required
                    className="z-input"
                    value={groupForm.leaderId}
                    onChange={(e) => setGroupForm({ ...groupForm, leaderId: e.target.value })}
                  >
                    <option value="">Select a lead</option>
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
              <div className="flex justify-end gap-3 pt-4 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setShowCreateGroup(false)}
                  className="z-btn z-btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="z-btn z-btn-primary">
                  Create Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Task Modal */}
      {showAssignTask && (
        <div
          className="fixed inset-0 bg-[#0F172A]/45 flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="assign-group-task-title"
        >
          <div className="bg-white border border-[#E2E8F0] rounded-lg w-full max-w-md p-6">
            <h2 id="assign-group-task-title" className="text-lg font-semibold text-[#0F172A] mb-4">
              Assign Project Task
            </h2>
            <form onSubmit={handleAssignTask} className="space-y-4">
              <div>
                <label htmlFor="gt-title" className="z-label">Task title</label>
                <input
                  id="gt-title"
                  required
                  type="text"
                  className="z-input"
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor="gt-desc" className="z-label">Description</label>
                <textarea
                  id="gt-desc"
                  className="z-input min-h-[84px]"
                  rows={3}
                  value={taskForm.description}
                  onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor="gt-deadline" className="z-label">Deadline (optional)</label>
                <input
                  id="gt-deadline"
                  type="date"
                  className="z-input"
                  value={taskForm.deadline}
                  onChange={(e) => setTaskForm({ ...taskForm, deadline: e.target.value })}
                />
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setShowAssignTask(false)}
                  className="z-btn z-btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="z-btn z-btn-emerald">
                  Assign Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {showReviewTask && selectedTask && (
        <div
          className="fixed inset-0 bg-[#0F172A]/45 flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-task-title"
        >
          <div className="bg-white border border-[#E2E8F0] rounded-lg w-full max-w-md p-6">
            <h2 id="review-task-title" className="text-lg font-semibold text-[#0F172A] mb-4">
              Review Deliverable: {selectedTask.title}
            </h2>
            <form onSubmit={handleReviewTask} className="space-y-4">
              <div>
                <label htmlFor="review-decision" className="z-label">Decision</label>
                <select
                  id="review-decision"
                  required
                  className="z-input"
                  value={reviewForm.action}
                  onChange={(e) => setReviewForm({ ...reviewForm, action: e.target.value })}
                >
                  <option value="">Select decision</option>
                  <option value="Accept">Accept (Mark Completed)</option>
                  <option value="Reject">Request Revisions (Return to In Progress)</option>
                </select>
              </div>
              {reviewForm.action === "Reject" && (
                <div>
                  <label htmlFor="review-reject-feedback" className="z-label text-[#B91C1C]">
                    Revision feedback (required)
                  </label>
                  <textarea
                    id="review-reject-feedback"
                    required
                    className="z-input min-h-[84px]"
                    rows={3}
                    value={reviewForm.hrFeedback}
                    onChange={(e) => setReviewForm({ ...reviewForm, hrFeedback: e.target.value })}
                  />
                </div>
              )}
              {reviewForm.action === "Accept" && (
                <div>
                  <label htmlFor="review-accept-feedback" className="z-label">
                    Notes (optional)
                  </label>
                  <textarea
                    id="review-accept-feedback"
                    className="z-input min-h-[72px]"
                    rows={2}
                    value={reviewForm.hrFeedback}
                    onChange={(e) => setReviewForm({ ...reviewForm, hrFeedback: e.target.value })}
                  />
                </div>
              )}
              <div className="flex justify-end gap-3 pt-4 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setShowReviewTask(false)}
                  className="z-btn z-btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="z-btn z-btn-primary">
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
