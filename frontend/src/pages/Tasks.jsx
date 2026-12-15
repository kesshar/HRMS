import { useEffect, useState, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";

const STATUS_BADGE = {
  Assigned: "z-badge z-badge-warn",
  Pending: "z-badge z-badge-warn",
  "In Progress": "z-badge z-badge-info",
  Completed: "z-badge z-badge-success",
  Overdue: "z-badge z-badge-error",
};

const QUICK_FILTERS = [
  { label: "All", value: "All" },
  { label: "Pending", value: "Pending" },
  { label: "In Progress", value: "In Progress" },
  { label: "Completed", value: "Completed" },
  { label: "Overdue", value: "Overdue" },
];

const priorityBadgeClass = (priority) => {
  const p = String(priority || "").toLowerCase();
  if (p === "urgent" || p === "high") return "z-badge z-badge-error";
  if (p === "medium") return "z-badge z-badge-warn";
  return "z-badge z-badge-success";
};

function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [deleteLoading, setDeleteLoading] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedTasks, setSelectedTasks] = useState([]);
  const [sortConfig, setSortConfig] = useState({ key: "deadline", direction: "asc" });
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [toast, setToast] = useState({ show: false, message: "", type: "success" });
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false);
  const searchInputRef = useRef(null);

  const navigate = useNavigate();

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: "", type: "success" }), 3000);
  };

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const res = await API.get("/tasks");
      setTasks(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error("Error fetching tasks:", error);
      showToast("Failed to load tasks", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        if (showDetailsModal) setShowDetailsModal(false);
        else if (showDeleteModal) {
          setShowDeleteModal(false);
          setTaskToDelete(null);
        } else if (showBulkDeleteModal) setShowBulkDeleteModal(false);
        else if (selectedTasks.length > 0) setSelectedTasks([]);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showDetailsModal, showDeleteModal, showBulkDeleteModal, selectedTasks.length]);

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      await API.put(`/tasks/${taskId}/status`, { status: newStatus });
      setTasks((prev) =>
        prev.map((task) =>
          task._id === taskId ? { ...task, status: newStatus } : task
        )
      );
      setSelectedTask((prev) =>
        prev && prev._id === taskId ? { ...prev, status: newStatus } : prev
      );
      showToast("Task status updated");
    } catch (error) {
      console.error("Error updating task status:", error);
      showToast(
        error.response?.data?.error ||
          error.response?.data?.message ||
          "Failed to update task status",
        "error"
      );
    }
  };

  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
  };

  const isTaskOverdue = (task) => {
    if (task.status === "Overdue") return true;
    const due = task.deadline || task.dueDate;
    return Boolean(due && new Date(due) < new Date() && task.status !== "Completed");
  };

  const filteredTasks = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return tasks.filter((task) => {
      let matchesStatus = filter === "All";
      if (filter === "Pending") {
        matchesStatus =
          task.status === "Pending" ||
          task.status === "Assigned" ||
          task.status === "In Pending";
      } else if (filter === "Overdue") {
        matchesStatus = isTaskOverdue(task);
      } else if (filter !== "All") {
        matchesStatus = task.status === filter;
      }

      const matchesSearch =
        !q ||
        task.title?.toLowerCase().includes(q) ||
        task.assignedTo?.name?.toLowerCase().includes(q) ||
        task.description?.toLowerCase().includes(q) ||
        task.assignedTo?.email?.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [tasks, filter, searchTerm]);

  const sortedTasks = useMemo(() => {
    const copy = [...filteredTasks];
    copy.sort((a, b) => {
      let aVal = a[sortConfig.key] || "";
      let bVal = b[sortConfig.key] || "";
      if (sortConfig.key === "assignedTo") {
        aVal = (a.assignedTo?.name || "").toLowerCase();
        bVal = (b.assignedTo?.name || "").toLowerCase();
      } else if (sortConfig.key === "deadline") {
        aVal = a.deadline || a.dueDate ? new Date(a.deadline || a.dueDate).getTime() : 0;
        bVal = b.deadline || b.dueDate ? new Date(b.deadline || b.dueDate).getTime() : 0;
      } else if (typeof aVal === "string") {
        aVal = aVal.toLowerCase();
        bVal = String(bVal).toLowerCase();
      }
      if (aVal < bVal) return sortConfig.direction === "asc" ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === "asc" ? 1 : -1;
      return 0;
    });
    return copy;
  }, [filteredTasks, sortConfig]);

  const totalPages = Math.max(1, Math.ceil(sortedTasks.length / itemsPerPage));
  const indexOfFirstItem = (currentPage - 1) * itemsPerPage;
  const indexOfLastItem = currentPage * itemsPerPage;
  const currentItems = sortedTasks.slice(indexOfFirstItem, indexOfLastItem);
  const allCurrentSelected =
    currentItems.length > 0 && currentItems.every((t) => selectedTasks.includes(t._id));

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSelectAll = () => {
    if (allCurrentSelected) {
      setSelectedTasks((prev) =>
        prev.filter((id) => !currentItems.some((item) => item._id === id))
      );
    } else {
      const next = new Set([...selectedTasks, ...currentItems.map((t) => t._id)]);
      setSelectedTasks([...next]);
    }
  };

  const handleSelectTask = (taskId) => {
    setSelectedTasks((prev) =>
      prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId]
    );
  };

  const handleBulkDelete = async () => {
    try {
      setDeleteLoading("bulk");
      await Promise.all(selectedTasks.map((taskId) => API.delete(`/tasks/${taskId}`)));
      const deletedCount = selectedTasks.length;
      setTasks((prev) => prev.filter((t) => !selectedTasks.includes(t._id)));
      showToast(`Deleted ${deletedCount} task${deletedCount !== 1 ? "s" : ""}`);
      setSelectedTasks([]);
      setShowBulkDeleteModal(false);
    } catch (error) {
      console.error("Error deleting tasks:", error);
      showToast("Failed to delete selected tasks", "error");
    } finally {
      setDeleteLoading(null);
    }
  };

  const openDeleteModal = (task) => {
    setTaskToDelete(task);
    setShowDeleteModal(true);
  };

  const handleDelete = async () => {
    if (!taskToDelete) return;
    try {
      setDeleteLoading(taskToDelete._id);
      await API.delete(`/tasks/${taskToDelete._id}`);
      setTasks((prev) => prev.filter((t) => t._id !== taskToDelete._id));
      setSelectedTasks((prev) => prev.filter((id) => id !== taskToDelete._id));
      showToast(`Deleted "${taskToDelete.title}"`);
      setShowDeleteModal(false);
      setTaskToDelete(null);
    } catch (error) {
      console.error("Error deleting task:", error);
      showToast(error.response?.data?.message || "Failed to delete task", "error");
    } finally {
      setDeleteLoading(null);
    }
  };

  const exportToCSV = () => {
    try {
      const headers = [
        "Title",
        "Description",
        "Status",
        "Assigned To",
        "Email",
        "Due Date",
        "Created At",
      ];
      const rows = sortedTasks.map((t) => [
        t.title || "",
        t.description || "",
        t.status || "",
        t.assignedTo?.name || "Unassigned",
        t.assignedTo?.email || "",
        t.deadline || t.dueDate ? new Date(t.deadline || t.dueDate).toLocaleDateString() : "",
        t.createdAt ? new Date(t.createdAt).toLocaleDateString() : "",
      ]);
      const csv = [headers, ...rows]
        .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
        .join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `tasks_export_${new Date().toISOString().split("T")[0]}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast("Tasks exported to CSV");
    } catch (error) {
      console.error("Error exporting tasks:", error);
      showToast("Failed to export tasks", "error");
    }
  };

  const totalTasks = tasks.length;
  const completedCount = tasks.filter((t) => t.status === "Completed").length;
  const inProgressCount = tasks.filter(
    (t) => t.status === "In Progress" || t.status === "in_progress"
  ).length;
  const pendingCount = tasks.filter(
    (t) => t.status === "Assigned" || t.status === "Pending" || t.status === "In Pending"
  ).length;
  const overdueCount = tasks.filter((t) => isTaskOverdue(t)).length;
  const completionRate =
    totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0;

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-[#E2E8F0] border-t-[#1D4ED8] rounded-full animate-spin mx-auto" />
          <p className="mt-3 text-sm text-[#475569]">Loading tasks...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Toast */}
      {toast.show && (
        <div
          role="status"
          className={`fixed bottom-4 right-4 z-50 px-4 py-3 rounded-lg border text-sm font-medium ${
            toast.type === "success"
              ? "bg-[#ECFDF5] border-[#A7F3D0] text-[#047857]"
              : "bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]"
          }`}
        >
          {toast.message}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A]">Task Management</h1>
          <p className="text-sm text-[#475569] mt-1">
            Assign deliverables, track deadlines, filter status queues, and export CSV records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {selectedTasks.length > 0 && (
            <button
              type="button"
              onClick={() => setShowBulkDeleteModal(true)}
              className="z-btn z-btn-danger"
            >
              Delete Selected ({selectedTasks.length})
            </button>
          )}
          <button type="button" onClick={exportToCSV} className="z-btn z-btn-secondary">
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => navigate("/admin/assign-task")}
            className="z-btn z-btn-primary"
          >
            + Assign Task
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        <div className="z-panel p-4">
          <p className="text-xs font-medium text-[#475569]">Total</p>
          <p className="text-2xl font-semibold text-[#0F172A] mt-1 tabular-nums">{totalTasks}</p>
          <p className="text-xs text-[#64748B] mt-0.5">All tasks</p>
        </div>
        <div className="z-panel p-4">
          <p className="text-xs font-medium text-[#475569]">Pending</p>
          <p className="text-2xl font-semibold text-[#B45309] mt-1 tabular-nums">{pendingCount}</p>
          <p className="text-xs text-[#64748B] mt-0.5">Awaiting start</p>
        </div>
        <div className="z-panel p-4">
          <p className="text-xs font-medium text-[#475569]">In Progress</p>
          <p className="text-2xl font-semibold text-[#1D4ED8] mt-1 tabular-nums">{inProgressCount}</p>
          <p className="text-xs text-[#64748B] mt-0.5">Active work</p>
        </div>
        <div className="z-panel p-4">
          <p className="text-xs font-medium text-[#475569]">Completed</p>
          <p className="text-2xl font-semibold text-[#047857] mt-1 tabular-nums">{completedCount}</p>
          <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">{completionRate}% completion</p>
        </div>
        <div className="z-panel p-4 col-span-2 sm:col-span-1">
          <p className="text-xs font-medium text-[#475569]">Overdue</p>
          <p className="text-2xl font-semibold text-[#B91C1C] mt-1 tabular-nums">{overdueCount}</p>
          <p className="text-xs text-[#64748B] mt-0.5">Past due date</p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="z-panel p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-2">
            <label htmlFor="tasks-search" className="z-label">
              Search
            </label>
            <input
              ref={searchInputRef}
              id="tasks-search"
              type="text"
              placeholder="Search tasks by title, employee, or description..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="z-input"
            />
          </div>

          <div>
            <label htmlFor="tasks-status-filter" className="z-label">
              Status
            </label>
            <select
              id="tasks-status-filter"
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="z-input"
            >
              <option value="All">All Statuses</option>
              <option value="Assigned">Assigned</option>
              <option value="Pending">Pending / Assigned</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="Overdue">Overdue</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setFilter("All");
                setCurrentPage(1);
              }}
              className="z-btn z-btn-secondary w-full"
            >
              Clear Filters
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E2E8F0]">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Quick status filters">
            {QUICK_FILTERS.map((item) => {
              const active = filter === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => {
                    setFilter(item.value);
                    setCurrentPage(1);
                  }}
                  aria-pressed={active}
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium border min-h-[38px] transition-colors ${
                    active
                      ? "bg-[#1D4ED8] text-white border-[#1D4ED8]"
                      : "bg-white text-[#475569] border-[#CBD5E1] hover:bg-[#F1F5F9]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <p className="text-xs text-[#475569] tabular-nums">
            {sortedTasks.length > 0
              ? `Showing ${indexOfFirstItem + 1} to ${Math.min(indexOfLastItem, sortedTasks.length)} of ${sortedTasks.length} tasks`
              : "0 matching tasks"}
          </p>
        </div>
      </div>

      {/* Tasks Table */}
      <div className="z-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="z-table">
            <thead>
              <tr>
                <th className="w-10">
                  <input
                    type="checkbox"
                    checked={allCurrentSelected}
                    onChange={handleSelectAll}
                    className="w-4 h-4 accent-[#1D4ED8]"
                    aria-label="Select all tasks on this page"
                  />
                </th>
                <th>
                  <button
                    type="button"
                    onClick={() => handleSort("assignedTo")}
                    className="font-semibold text-[#475569] hover:text-[#0F172A] inline-flex items-center gap-1"
                  >
                    Employee {sortConfig.key === "assignedTo" && (sortConfig.direction === "asc" ? "↑" : "↓")}
                  </button>
                </th>
                <th>
                  <button
                    type="button"
                    onClick={() => handleSort("title")}
                    className="font-semibold text-[#475569] hover:text-[#0F172A] inline-flex items-center gap-1"
                  >
                    Task Details {sortConfig.key === "title" && (sortConfig.direction === "asc" ? "↑" : "↓")}
                  </button>
                </th>
                <th>
                  <button
                    type="button"
                    onClick={() => handleSort("status")}
                    className="font-semibold text-[#475569] hover:text-[#0F172A] inline-flex items-center gap-1"
                  >
                    Status {sortConfig.key === "status" && (sortConfig.direction === "asc" ? "↑" : "↓")}
                  </button>
                </th>
                <th>
                  <button
                    type="button"
                    onClick={() => handleSort("deadline")}
                    className="font-semibold text-[#475569] hover:text-[#0F172A] inline-flex items-center gap-1"
                  >
                    Due Date {sortConfig.key === "deadline" && (sortConfig.direction === "asc" ? "↑" : "↓")}
                  </button>
                </th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {currentItems.length > 0 ? (
                currentItems.map((task) => {
                  const due = task.deadline || task.dueDate;
                  const overdue = isTaskOverdue(task);
                  const assigneeName = task.assignedTo?.name || "Unassigned";
                  return (
                    <tr
                      key={task._id}
                      className={selectedTasks.includes(task._id) ? "bg-[#EFF6FF]/60" : ""}
                    >
                      <td>
                        <input
                          type="checkbox"
                          checked={selectedTasks.includes(task._id)}
                          onChange={() => handleSelectTask(task._id)}
                          className="w-4 h-4 accent-[#1D4ED8]"
                          aria-label={`Select task ${task.title}`}
                        />
                      </td>
                      <td>
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] flex items-center justify-center text-xs font-semibold flex-shrink-0">
                            {assigneeName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-medium text-[#0F172A]">{assigneeName}</p>
                            <p className="text-xs text-[#475569]">
                              {task.assignedTo?.email || "No email"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTask(task);
                            setShowDetailsModal(true);
                          }}
                          className="text-left hover:text-[#1D4ED8]"
                          aria-label={`View details of ${task.title}`}
                        >
                          <p className="font-medium text-[#0F172A]">{task.title}</p>
                          {task.description && (
                            <p className="text-xs text-[#475569] line-clamp-1 mt-0.5">
                              {task.description}
                            </p>
                          )}
                        </button>
                      </td>
                      <td>
                        <label htmlFor={`admin-task-status-${task._id}`} className="sr-only">
                          Status for {task.title}
                        </label>
                        <select
                          id={`admin-task-status-${task._id}`}
                          value={task.status}
                          onChange={(e) => handleStatusChange(task._id, e.target.value)}
                          className="z-input py-1.5 min-h-[38px] max-w-[155px]"
                        >
                          <option value="Assigned">Assigned</option>
                          {task.status === "Pending" && (
                            <option value="Pending">Pending</option>
                          )}
                          <option value="In Progress">In Progress</option>
                          <option value="Completed">Completed</option>
                          {task.status === "Overdue" && (
                            <option value="Overdue">Overdue</option>
                          )}
                        </select>
                      </td>
                      <td className="tabular-nums">
                        <span className={overdue ? "text-[#B91C1C] font-medium" : "text-[#475569]"}>
                          {due
                            ? new Date(due).toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })
                            : "—"}
                        </span>
                      </td>
                      <td className="text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedTask(task);
                              setShowDetailsModal(true);
                            }}
                            className="px-3 py-1.5 rounded-lg text-xs font-medium border border-[#CBD5E1] bg-white text-[#1E293B] hover:bg-[#F1F5F9] min-h-[38px]"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => openDeleteModal(task)}
                            disabled={deleteLoading === task._id}
                            className="px-3 py-1.5 rounded-lg text-xs font-medium border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2] min-h-[38px]"
                          >
                            {deleteLoading === task._id ? "..." : "Delete"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="6" className="text-center py-12">
                    <p className="font-medium text-[#0F172A]">No tasks found</p>
                    <p className="text-xs text-[#475569] mt-1">
                      Try adjusting your search or filter, or assign a new task.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate("/admin/assign-task")}
                      className="z-btn z-btn-primary mt-4"
                    >
                      + Assign New Task
                    </button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Numbered Pagination */}
        {sortedTasks.length > 0 && totalPages > 1 && (
          <div className="px-5 py-4 border-t border-[#E2E8F0] flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-xs text-[#475569] tabular-nums">
              Showing {indexOfFirstItem + 1} to {Math.min(indexOfLastItem, sortedTasks.length)} of{" "}
              {sortedTasks.length} tasks
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => handlePageChange(currentPage - 1)}
                className="z-btn z-btn-secondary min-h-[36px]"
                aria-label="Previous page"
              >
                Previous
              </button>

              {Array.from({ length: totalPages }, (_, index) => {
                const pageNumber = index + 1;
                if (
                  pageNumber === 1 ||
                  pageNumber === totalPages ||
                  (pageNumber >= currentPage - 1 && pageNumber <= currentPage + 1)
                ) {
                  return (
                    <button
                      key={pageNumber}
                      type="button"
                      onClick={() => handlePageChange(pageNumber)}
                      aria-label={`Page ${pageNumber}`}
                      aria-current={currentPage === pageNumber ? "page" : undefined}
                      className={`min-h-[36px] min-w-[36px] rounded-lg px-2.5 text-xs font-medium tabular-nums transition-colors ${
                        currentPage === pageNumber
                          ? "bg-[#1D4ED8] text-white"
                          : "border border-[#CBD5E1] bg-white text-[#475569] hover:bg-[#F1F5F9]"
                      }`}
                    >
                      {pageNumber}
                    </button>
                  );
                }
                if (pageNumber === currentPage - 2 || pageNumber === currentPage + 2) {
                  return (
                    <span key={pageNumber} className="px-1 text-xs text-[#64748B]">
                      ...
                    </span>
                  );
                }
                return null;
              })}

              <button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() => handlePageChange(currentPage + 1)}
                className="z-btn z-btn-secondary min-h-[36px]"
                aria-label="Next page"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Keyboard Hint */}
      <p className="text-center text-xs text-[#64748B]">
        Ctrl/Cmd + K: Focus search · Esc: Clear selection or close modal · Tab: Navigate
      </p>

      {/* Task Details Modal */}
      {showDetailsModal && selectedTask && (
        <div
          className="fixed inset-0 bg-[#0F172A]/45 flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="task-detail-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowDetailsModal(false);
          }}
        >
          <div className="bg-white border border-[#E2E8F0] rounded-lg max-w-2xl max-h-[90vh] w-full overflow-y-auto">
            <div className="px-6 py-4 bg-[#F1F5F9] border-b border-[#E2E8F0] flex items-start justify-between gap-4">
              <div>
                <h2 id="task-detail-title" className="text-lg font-semibold text-[#0F172A]">
                  {selectedTask.title}
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className={STATUS_BADGE[selectedTask.status] || "z-badge z-badge-neutral"}>
                    {selectedTask.status}
                  </span>
                  {selectedTask.priority && (
                    <span className={priorityBadgeClass(selectedTask.priority)}>
                      Priority: {selectedTask.priority}
                    </span>
                  )}
                  {selectedTask.category && (
                    <span className="z-badge z-badge-neutral">{selectedTask.category}</span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDetailsModal(false)}
                aria-label="Close task details"
                className="min-h-[40px] px-3 rounded-lg text-sm font-medium text-[#475569] hover:bg-white hover:text-[#0F172A]"
              >
                Close
              </button>
            </div>

            <div className="p-6 space-y-5 text-sm">
              {selectedTask.description && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#475569]">
                    Description
                  </p>
                  <p className="mt-1.5 whitespace-pre-wrap text-[#1E293B] leading-relaxed">
                    {selectedTask.description}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 border-t border-[#E2E8F0] pt-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#475569]">
                    Assigned To
                  </p>
                  <div className="mt-1.5 flex items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-xs font-semibold text-[#1D4ED8]">
                      {(selectedTask.assignedTo?.name || "?").charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-medium text-[#0F172A]">
                        {selectedTask.assignedTo?.name || "Unassigned"}
                      </p>
                      <p className="text-xs text-[#475569]">
                        {selectedTask.assignedTo?.email || "No email"}
                      </p>
                    </div>
                  </div>
                </div>

                {selectedTask.assignedBy && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#475569]">
                      Assigned By
                    </p>
                    <p className="mt-1.5 font-medium text-[#0F172A]">
                      {selectedTask.assignedBy.name || selectedTask.assignedBy}
                    </p>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 border-t border-[#E2E8F0] pt-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#475569]">
                    Due Date
                  </p>
                  <p className="mt-1 text-xs font-medium text-[#0F172A] tabular-nums">
                    {selectedTask.deadline || selectedTask.dueDate
                      ? new Date(
                          selectedTask.deadline || selectedTask.dueDate
                        ).toLocaleDateString("en-US", {
                          weekday: "long",
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })
                      : "—"}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#475569]">
                    Created At
                  </p>
                  <p className="mt-1 text-xs font-medium text-[#0F172A] tabular-nums">
                    {selectedTask.createdAt
                      ? new Date(selectedTask.createdAt).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })
                      : "—"}
                  </p>
                </div>
              </div>

              {selectedTask.attachments && selectedTask.attachments.length > 0 && (
                <div className="border-t border-[#E2E8F0] pt-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#475569]">
                    Attachments
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {selectedTask.attachments.map((attachment, index) => (
                      <li
                        key={index}
                        className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A]"
                      >
                        {attachment.name || String(attachment)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {selectedTask.notes && selectedTask.notes.length > 0 && (
                <div className="border-t border-[#E2E8F0] pt-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#475569]">
                    Notes
                  </p>
                  <div className="mt-2 space-y-2">
                    {selectedTask.notes.map((note, index) => (
                      <div
                        key={index}
                        className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs"
                      >
                        <p className="text-[#0F172A]">{note.content}</p>
                        <p className="mt-1 text-[#475569] tabular-nums">
                          By {note.author?.name || "Unknown"} ·{" "}
                          {note.createdAt ? new Date(note.createdAt).toLocaleString() : ""}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-4">
                <div className="flex items-center gap-2.5">
                  <label htmlFor="detail-status" className="text-xs font-medium text-[#475569]">
                    Update status:
                  </label>
                  <select
                    id="detail-status"
                    value={selectedTask.status}
                    onChange={(e) => handleStatusChange(selectedTask._id, e.target.value)}
                    className="z-input w-40 py-1.5 min-h-[38px] text-xs"
                  >
                    <option value="Assigned">Assigned</option>
                    {selectedTask.status === "Pending" && (
                      <option value="Pending">Pending</option>
                    )}
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => setShowDetailsModal(false)}
                  className="z-btn z-btn-primary"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Single Delete Modal */}
      {showDeleteModal && taskToDelete && (
        <div
          className="fixed inset-0 bg-[#0F172A]/45 flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-task-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowDeleteModal(false);
              setTaskToDelete(null);
            }
          }}
        >
          <div className="bg-white border border-[#E2E8F0] rounded-lg max-w-md w-full p-6 space-y-4">
            <div>
              <h2 id="delete-task-title" className="text-lg font-semibold text-[#0F172A]">
                Delete Task
              </h2>
              <p className="text-xs text-[#475569] mt-1">This action cannot be undone.</p>
            </div>

            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-1.5">
              <p className="text-sm font-semibold text-[#0F172A]">{taskToDelete.title}</p>
              {taskToDelete.description && (
                <p className="text-xs text-[#475569]">{taskToDelete.description}</p>
              )}
              <div className="pt-1 flex flex-wrap gap-3 text-xs text-[#475569]">
                <span>Assigned to: {taskToDelete.assignedTo?.name || "Unassigned"}</span>
                <span>Status: {taskToDelete.status}</span>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  setTaskToDelete(null);
                }}
                disabled={deleteLoading === taskToDelete._id}
                className="z-btn z-btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleteLoading === taskToDelete._id}
                className="z-btn z-btn-danger"
              >
                {deleteLoading === taskToDelete._id ? "Deleting..." : "Delete Task"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Modal */}
      {showBulkDeleteModal && (
        <div
          className="fixed inset-0 bg-[#0F172A]/45 flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="bulk-delete-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowBulkDeleteModal(false);
          }}
        >
          <div className="bg-white border border-[#E2E8F0] rounded-lg max-w-md w-full p-6 space-y-4">
            <div>
              <h2 id="bulk-delete-title" className="text-lg font-semibold text-[#0F172A]">
                Delete {selectedTasks.length} Selected Tasks
              </h2>
              <p className="text-xs text-[#475569] mt-1">
                This permanently removes all selected tasks below.
              </p>
            </div>

            <div className="max-h-56 divide-y divide-[#E2E8F0] overflow-y-auto rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]">
              {tasks
                .filter((task) => selectedTasks.includes(task._id))
                .map((task) => (
                  <div key={task._id} className="px-3.5 py-2.5">
                    <p className="text-sm font-medium text-[#0F172A]">{task.title}</p>
                    <p className="text-xs text-[#475569]">
                      Assigned to: {task.assignedTo?.name || "Unassigned"}
                    </p>
                  </div>
                ))}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowBulkDeleteModal(false)}
                disabled={deleteLoading === "bulk"}
                className="z-btn z-btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleBulkDelete}
                disabled={deleteLoading === "bulk"}
                className="z-btn z-btn-danger"
              >
                {deleteLoading === "bulk" ? "Deleting..." : `Delete ${selectedTasks.length} Tasks`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Tasks;
