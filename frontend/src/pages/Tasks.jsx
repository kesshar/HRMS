import { useEffect, useState, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import PageHeader from "../components/PageHeader";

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
      showToast("Failed to fetch tasks", "error");
    } finally {
      setLoading(false);
    }
  };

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
        error.response?.data?.error || error.response?.data?.message || "Failed to update task status",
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

      const q = searchTerm.toLowerCase();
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
      link.click();
      URL.revokeObjectURL(url);
      showToast("Tasks exported to CSV");
    } catch (error) {
      console.error("Error exporting tasks:", error);
      showToast("Failed to export tasks", "error");
    }
  };

  const statusBadgeClass = (status) => {
    if (status === "Completed") return "z-badge z-badge-success";
    if (status === "In Progress") return "z-badge z-badge-info";
    if (status === "Overdue") return "z-badge z-badge-danger";
    return "z-badge z-badge-warning";
  };

  const priorityBadgeClass = (priority) => {
    const p = String(priority || "").toLowerCase();
    if (p === "urgent" || p === "high") return "z-badge z-badge-danger";
    if (p === "medium") return "z-badge z-badge-warning";
    return "z-badge z-badge-success";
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
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#E2E3DE] border-t-[#0F4C45]" />
          <p className="mt-3 text-sm text-[#4A5562]">Loading tasks...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {toast.show && (
        <div
          role="status"
          className={`fixed bottom-4 right-4 z-50 rounded-md border px-4 py-2.5 text-sm font-medium shadow-md ${
            toast.type === "error"
              ? "border-[#F8C4C4] bg-[#FEF2F2] text-[#991B1B]"
              : "border-[#B4DFCA] bg-[#ECF7F1] text-[#0F5E3C]"
          }`}
        >
          {toast.message}
        </div>
      )}

      <PageHeader
        eyebrow="Operations"
        title="Task Management"
        description="Assign deliverables, track deadlines, filter status queues, and export CSV records."
        actions={
          <>
            {selectedTasks.length > 0 && (
              <button
                type="button"
                onClick={() => setShowBulkDeleteModal(true)}
                className="z-btn z-btn-danger z-btn-sm"
              >
                Delete Selected ({selectedTasks.length})
              </button>
            )}
            <button type="button" onClick={exportToCSV} className="z-btn z-btn-secondary z-btn-sm">
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => navigate("/admin/assign-task")}
              className="z-btn z-btn-primary z-btn-sm"
            >
              + Assign Task
            </button>
          </>
        }
      />

      {/* Summary Strip */}
      <div className="z-panel mb-6 grid grid-cols-2 divide-y divide-[#E2E3DE] sm:grid-cols-5 sm:divide-x sm:divide-y-0">
        <div className="flex flex-col justify-between p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">Total</p>
          <div>
            <p className="font-heading mt-1 text-xl font-semibold tabular-nums text-[#14191F]">
              {totalTasks}
            </p>
            <p className="mt-0.5 text-xs text-[#5D6775]">All tasks</p>
          </div>
        </div>
        <div className="flex flex-col justify-between p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">
            Pending
          </p>
          <div>
            <p className="font-heading mt-1 text-xl font-semibold tabular-nums text-[#854D0E]">
              {pendingCount}
            </p>
            <p className="mt-0.5 text-xs text-[#5D6775]">Awaiting start</p>
          </div>
        </div>
        <div className="flex flex-col justify-between p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">In Progress</p>
          <div>
            <p className="font-heading mt-1 text-xl font-semibold tabular-nums text-[#1E4E79]">
              {inProgressCount}
            </p>
            <p className="mt-0.5 text-xs text-[#5D6775]">Active work</p>
          </div>
        </div>
        <div className="flex flex-col justify-between p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">Completed</p>
          <div>
            <p className="font-heading mt-1 text-xl font-semibold tabular-nums text-[#0F5E3C]">
              {completedCount}
            </p>
            <p className="mt-0.5 text-xs text-[#5D6775]">{completionRate}% completion</p>
          </div>
        </div>
        <div className="col-span-2 flex flex-col justify-between p-4 sm:col-span-1">
          <p className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">Overdue</p>
          <div>
            <p className="font-heading mt-1 text-xl font-semibold tabular-nums text-[#991B1B]">
              {overdueCount}
            </p>
            <p className="mt-0.5 text-xs text-[#5D6775]">Past due date</p>
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="z-panel mb-6 space-y-3 p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-6">
            <input
              ref={searchInputRef}
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search tasks by title, employee, or description..."
              aria-label="Search tasks"
              className="z-input"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter by status"
              className="z-select"
            >
              <option value="All">All Status</option>
              <option value="Assigned">Assigned</option>
              <option value="Pending">Pending / Assigned</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="Overdue">Overdue</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setFilter("All");
                setCurrentPage(1);
              }}
              className="z-btn z-btn-secondary w-full"
              aria-label="Clear filters"
            >
              Clear Filters
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#ECECE8] pt-3">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick status filters">
            {[
              { label: "All", value: "All" },
              { label: "Pending", value: "Pending" },
              { label: "In Progress", value: "In Progress" },
              { label: "Completed", value: "Completed" },
              { label: "Overdue", value: "Overdue" },
            ].map((status) => (
              <button
                key={status.value}
                type="button"
                onClick={() => {
                  setFilter(status.value);
                  setCurrentPage(1);
                }}
                aria-pressed={filter === status.value}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  filter === status.value
                    ? "bg-[#0F4C45] text-white"
                    : "bg-[#F1F1EE] text-[#4A5562] hover:bg-[#ECECE8] hover:text-[#14191F]"
                }`}
              >
                {status.label}
              </button>
            ))}
          </div>

          <p className="text-xs text-[#5D6775]">
            {sortedTasks.length > 0
              ? `Showing ${indexOfFirstItem + 1} to ${Math.min(indexOfLastItem, sortedTasks.length)} of ${sortedTasks.length} tasks`
              : "0 matching tasks"}
          </p>
        </div>
      </div>

      {/* Tasks Table */}
      <div className="z-panel overflow-hidden">
        <div className="z-table-wrap">
          <table className="z-table">
            <thead>
              <tr>
                <th className="w-10">
                  <input
                    type="checkbox"
                    checked={allCurrentSelected}
                    onChange={handleSelectAll}
                    aria-label="Select all tasks on page"
                    className="h-4 w-4 accent-[#0F4C45]"
                  />
                </th>
                <th>
                  <button
                    type="button"
                    onClick={() => handleSort("assignedTo")}
                    className="font-semibold uppercase"
                  >
                    Employee{" "}
                    {sortConfig.key === "assignedTo"
                      ? sortConfig.direction === "asc"
                        ? "↑"
                        : "↓"
                      : ""}
                  </button>
                </th>
                <th>
                  <button
                    type="button"
                    onClick={() => handleSort("title")}
                    className="font-semibold uppercase"
                  >
                    Task Details{" "}
                    {sortConfig.key === "title"
                      ? sortConfig.direction === "asc"
                        ? "↑"
                        : "↓"
                      : ""}
                  </button>
                </th>
                <th>
                  <button
                    type="button"
                    onClick={() => handleSort("status")}
                    className="font-semibold uppercase"
                  >
                    Status{" "}
                    {sortConfig.key === "status"
                      ? sortConfig.direction === "asc"
                        ? "↑"
                        : "↓"
                      : ""}
                  </button>
                </th>
                <th>
                  <button
                    type="button"
                    onClick={() => handleSort("deadline")}
                    className="font-semibold uppercase"
                  >
                    Due Date{" "}
                    {sortConfig.key === "deadline"
                      ? sortConfig.direction === "asc"
                        ? "↑"
                        : "↓"
                      : ""}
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
                      className={selectedTasks.includes(task._id) ? "bg-[#EAF3F1]/40" : ""}
                    >
                      <td>
                        <input
                          type="checkbox"
                          checked={selectedTasks.includes(task._id)}
                          onChange={() => handleSelectTask(task._id)}
                          aria-label={`Select task ${task.title}`}
                          className="h-4 w-4 accent-[#0F4C45]"
                        />
                      </td>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EAF3F1] text-xs font-semibold text-[#0F4C45]">
                            {assigneeName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-medium text-[#14191F]">{assigneeName}</p>
                            <p className="text-xs text-[#5D6775]">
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
                          className="text-left hover:text-[#0F4C45]"
                          aria-label={`View details of ${task.title}`}
                        >
                          <p className="font-medium text-[#14191F]">{task.title}</p>
                          {task.description && (
                            <p className="mt-0.5 line-clamp-1 text-xs text-[#5D6775]">
                              {task.description}
                            </p>
                          )}
                        </button>
                      </td>
                      <td>
                        <select
                          value={task.status}
                          onChange={(e) => handleStatusChange(task._id, e.target.value)}
                          aria-label={`Change status for ${task.title}`}
                          className="z-select w-36 py-1 text-xs"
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
                      <td
                        className={`font-mono text-xs tabular-nums ${
                          overdue ? "font-semibold text-[#991B1B]" : "text-[#4A5562]"
                        }`}
                      >
                        {due
                          ? new Date(due).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })
                          : "—"}
                      </td>
                      <td className="text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedTask(task);
                              setShowDetailsModal(true);
                            }}
                            className="z-btn z-btn-secondary z-btn-sm"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => openDeleteModal(task)}
                            disabled={deleteLoading === task._id}
                            className="z-btn z-btn-ghost z-btn-sm text-[#991B1B] hover:bg-[#FEF2F2]"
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
                  <td colSpan={6} className="py-12 text-center">
                    <p className="text-sm font-medium text-[#14191F]">No tasks found</p>
                    <p className="mt-1 text-xs text-[#5D6775]">
                      Try adjusting your search or filter, or assign a new task.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate("/admin/assign-task")}
                      className="z-btn z-btn-primary z-btn-sm mt-4"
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
          <div className="flex flex-col items-center justify-between gap-3 border-t border-[#E2E3DE] px-4 py-3 text-sm sm:flex-row">
            <span className="text-xs text-[#5D6775]">
              Showing {indexOfFirstItem + 1} to{" "}
              {Math.min(indexOfLastItem, sortedTasks.length)} of {sortedTasks.length} tasks
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => handlePageChange(currentPage - 1)}
                className="z-btn z-btn-secondary z-btn-sm"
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
                      className={`h-8 min-w-[2rem] rounded-md px-2 text-xs font-medium transition-colors ${
                        currentPage === pageNumber
                          ? "bg-[#0F4C45] text-white"
                          : "border border-[#E2E3DE] bg-white text-[#4A5562] hover:bg-[#F1F1EE]"
                      }`}
                    >
                      {pageNumber}
                    </button>
                  );
                }
                if (pageNumber === currentPage - 2 || pageNumber === currentPage + 2) {
                  return (
                    <span key={pageNumber} className="px-1 text-xs text-[#5D6775]">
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
                className="z-btn z-btn-secondary z-btn-sm"
                aria-label="Next page"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Keyboard Hint */}
      <p className="mt-4 text-center text-xs text-[#5D6775]">
        Ctrl/⌘ + K: Focus search · Esc: Clear selection or close modal · Tab: Navigate
      </p>

      {/* Delete Modal */}
      {showDeleteModal && taskToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14191F]/45 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowDeleteModal(false);
              setTaskToDelete(null);
            }
          }}
        >
          <div className="z-panel w-full max-w-md p-6">
            <h3 className="font-heading text-lg font-semibold text-[#14191F]">
              Delete Task
            </h3>
            <p className="mt-1 text-xs text-[#5D6775]">This action cannot be undone.</p>

            <div className="mt-4 rounded-md border border-[#E2E3DE] bg-[#F7F7F5] p-3.5">
              <p className="text-sm font-semibold text-[#14191F]">{taskToDelete.title}</p>
              {taskToDelete.description && (
                <p className="mt-1 text-xs text-[#4A5562]">{taskToDelete.description}</p>
              )}
              <div className="mt-2.5 flex flex-wrap gap-3 text-xs text-[#5D6775]">
                <span>Assigned to: {taskToDelete.assignedTo?.name || "Unassigned"}</span>
                <span>Status: {taskToDelete.status}</span>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  setTaskToDelete(null);
                }}
                disabled={deleteLoading === taskToDelete._id}
                className="z-btn z-btn-secondary z-btn-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleteLoading === taskToDelete._id}
                className="z-btn z-btn-danger z-btn-sm"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14191F]/45 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowBulkDeleteModal(false);
          }}
        >
          <div className="z-panel w-full max-w-md p-6">
            <h3 className="font-heading text-lg font-semibold text-[#14191F]">
              Delete {selectedTasks.length} Selected Tasks
            </h3>
            <p className="mt-1 text-xs text-[#5D6775]">
              This permanently removes all selected tasks below.
            </p>

            <div className="mt-4 max-h-56 divide-y divide-[#ECECE8] overflow-y-auto rounded-md border border-[#E2E3DE] bg-[#F7F7F5]">
              {tasks
                .filter((task) => selectedTasks.includes(task._id))
                .map((task) => (
                  <div key={task._id} className="px-3.5 py-2.5">
                    <p className="text-sm font-medium text-[#14191F]">{task.title}</p>
                    <p className="text-xs text-[#5D6775]">
                      Assigned to: {task.assignedTo?.name || "Unassigned"}
                    </p>
                  </div>
                ))}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowBulkDeleteModal(false)}
                disabled={deleteLoading === "bulk"}
                className="z-btn z-btn-secondary z-btn-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleBulkDelete}
                disabled={deleteLoading === "bulk"}
                className="z-btn z-btn-danger z-btn-sm"
              >
                {deleteLoading === "bulk" ? "Deleting..." : `Delete ${selectedTasks.length} Tasks`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {showDetailsModal && selectedTask && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14191F]/45 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowDetailsModal(false);
          }}
        >
          <div className="z-panel max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6">
            <div className="flex items-start justify-between gap-4 border-b border-[#ECECE8] pb-4">
              <div>
                <h3 className="font-heading text-lg font-semibold text-[#14191F]">
                  {selectedTask.title}
                </h3>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className={statusBadgeClass(selectedTask.status)}>
                    {selectedTask.status}
                  </span>
                  {selectedTask.priority && (
                    <span className={priorityBadgeClass(selectedTask.priority)}>
                      Priority: {selectedTask.priority}
                    </span>
                  )}
                  {selectedTask.category && (
                    <span className="z-badge">{selectedTask.category}</span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDetailsModal(false)}
                className="z-btn z-btn-ghost z-btn-sm"
              >
                Close
              </button>
            </div>

            <div className="mt-5 space-y-5 text-sm">
              {selectedTask.description && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
                    Description
                  </p>
                  <p className="mt-1.5 whitespace-pre-wrap text-[#14191F]">
                    {selectedTask.description}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 border-t border-[#ECECE8] pt-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
                    Assigned To
                  </p>
                  <div className="mt-1.5 flex items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EAF3F1] text-xs font-semibold text-[#0F4C45]">
                      {(selectedTask.assignedTo?.name || "?").charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-medium text-[#14191F]">
                        {selectedTask.assignedTo?.name || "Unassigned"}
                      </p>
                      <p className="text-xs text-[#5D6775]">
                        {selectedTask.assignedTo?.email || "No email"}
                      </p>
                    </div>
                  </div>
                </div>

                {selectedTask.assignedBy && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
                      Assigned By
                    </p>
                    <p className="mt-1.5 font-medium text-[#14191F]">
                      {selectedTask.assignedBy.name || selectedTask.assignedBy}
                    </p>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 border-t border-[#ECECE8] pt-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
                    Due Date
                  </p>
                  <p className="mt-1 font-mono text-xs text-[#14191F]">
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
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
                    Created At
                  </p>
                  <p className="mt-1 font-mono text-xs text-[#14191F]">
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
                <div className="border-t border-[#ECECE8] pt-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
                    Attachments
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {selectedTask.attachments.map((attachment, index) => (
                      <li
                        key={index}
                        className="rounded border border-[#E2E3DE] bg-[#F7F7F5] px-3 py-2 text-xs text-[#14191F]"
                      >
                        {attachment.name || String(attachment)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {selectedTask.notes && selectedTask.notes.length > 0 && (
                <div className="border-t border-[#ECECE8] pt-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
                    Notes
                  </p>
                  <div className="mt-2 space-y-2">
                    {selectedTask.notes.map((note, index) => (
                      <div
                        key={index}
                        className="rounded border border-[#E2E3DE] bg-[#F7F7F5] p-3 text-xs"
                      >
                        <p className="text-[#14191F]">{note.content}</p>
                        <p className="mt-1 text-[#5D6775]">
                          By {note.author?.name || "Unknown"} ·{" "}
                          {note.createdAt ? new Date(note.createdAt).toLocaleString() : ""}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#ECECE8] pt-4">
                <div className="flex items-center gap-2">
                  <label htmlFor="detail-status" className="text-xs font-medium text-[#5D6775]">
                    Update status:
                  </label>
                  <select
                    id="detail-status"
                    value={selectedTask.status}
                    onChange={(e) => handleStatusChange(selectedTask._id, e.target.value)}
                    className="z-select w-36 py-1 text-xs"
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
                  className="z-btn z-btn-secondary z-btn-sm"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Tasks;
