import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import API from "../services/api";
import PageHeader from "../components/PageHeader";

const getUserIdFromStorage = () => {
  const stored = localStorage.getItem("userId");
  if (stored) return stored;
  const token = localStorage.getItem("token") || localStorage.getItem("employeeToken");
  if (!token) return "";
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return payload.id || payload.userId || "";
  } catch {
    return "";
  }
};

const getIsAdminFromStorage = () => {
  const role = localStorage.getItem("userRole")?.toUpperCase();
  return role === "ADMIN" || role === "HR";
};

const getReportUserId = (value) => (value?._id || value || "").toString();

const EMPTY_FORM = {
  reportedUserId: "",
  reason: "",
  description: "",
  severity: "medium",
  anonymous: false,
  evidence: [],
};

const EMPTY_UPDATE = { status: "", reviewNotes: "", resolution: "" };

const statusBadge = (status) => {
  if (status === "resolved") return "z-badge z-badge-success";
  if (status === "under_review") return "z-badge z-badge-info";
  if (status === "dismissed") return "z-badge z-badge-danger";
  return "z-badge z-badge-warning";
};

const severityBadge = (severity) => {
  if (severity === "critical" || severity === "high") return "z-badge z-badge-danger";
  if (severity === "medium") return "z-badge z-badge-warning";
  return "z-badge z-badge-success";
};

const Reports = () => {
  const navigate = useNavigate();
  const [reports, setReports] = useState([]);
  const [myReports, setMyReports] = useState([]);
  const [reportsAgainstMe, setReportsAgainstMe] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [activeTab, setActiveTab] = useState(() =>
    getIsAdminFromStorage() ? "employee-filed" : "my-reports"
  );
  const [stats, setStats] = useState(null);
  const [isAdmin] = useState(getIsAdminFromStorage);
  const [currentUserId] = useState(getUserIdFromStorage);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [updateData, setUpdateData] = useState(EMPTY_UPDATE);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    loadReportData();
  }, [isAdmin]);

  const loadReportData = async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const requests = isAdmin
        ? [fetchAllReports(), fetchReportsAgainstMe(), fetchStats()]
        : [fetchEmployees(), fetchMyReports(), fetchReportsAgainstMe()];
      await Promise.all(requests);
    } catch (e) {
      console.error(e);
      setLoadError("Unable to load reports right now. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchEmployees = async () => {
    const r = await API.get("/employees");
    setEmployees(r.data || []);
  };

  const fetchAllReports = async () => {
    const r = await API.get("/reports/all");
    setReports(r.data.reports || []);
  };

  const fetchMyReports = async () => {
    const r = await API.get("/reports/my-reports");
    setMyReports(r.data.reports || []);
  };

  const fetchReportsAgainstMe = async () => {
    const r = await API.get("/reports/against-me");
    setReportsAgainstMe(r.data.reports || []);
  };

  const fetchStats = async () => {
    const r = await API.get("/reports/stats");
    setStats(r.data);
  };

  const createReport = async () => {
    if (isAdmin) {
      setError("Admins are not allowed to file reports.");
      return;
    }

    setIsSubmitting(true);
    setError("");
    try {
      await API.post("/reports", formData);
      setShowCreateModal(false);
      setFormData(EMPTY_FORM);
      fetchMyReports();
    } catch (e) {
      setError("Failed to submit report. Please try again.");
      console.error(e);
    } finally {
      setIsSubmitting(false);
    }
  };

  const canUpdateStatus = (report) => {
    if (isAdmin || !report) return false;
    return getReportUserId(report.reportedBy) === currentUserId?.toString();
  };

  const updateReportStatus = async (reportId, overridePayload) => {
    if (!canUpdateStatus(selectedReport)) {
      setError("You can update only reports filed by you.");
      return;
    }

    setIsSubmitting(true);
    setError("");
    try {
      await API.patch(`/reports/${reportId}/status`, overridePayload || updateData);
      setShowViewModal(false);
      setUpdateData(EMPTY_UPDATE);
      fetchMyReports();
      fetchReportsAgainstMe();
    } catch (e) {
      setError(e.response?.data?.message || "Unable to update this report.");
      console.error(e);
    } finally {
      setIsSubmitting(false);
    }
  };

  const displayReports =
    activeTab === "employee-filed"
      ? reports
      : activeTab === "my-reports"
      ? myReports
      : reportsAgainstMe;

  const totalReports = stats?.statusStats?.reduce((a, s) => a + s.count, 0) ?? 0;

  const tabs = isAdmin
    ? [
        { id: "employee-filed", label: "Filed by Employees", count: reports.length },
        { id: "against-me", label: "Filed Against Me", count: reportsAgainstMe.length },
      ]
    : [
        { id: "my-reports", label: "Filed by Me", count: myReports.length },
        { id: "against-me", label: "Against Me", count: reportsAgainstMe.length },
      ];

  const reporterLabel = (report) => {
    const rid = getReportUserId(report.reportedBy);
    if (rid === currentUserId?.toString()) return "You";
    if (report.anonymous && !isAdmin) return "Anonymous";
    return report.reportedBy?.name || (report.anonymous ? "Anonymous" : "N/A");
  };

  return (
    <div>
      <PageHeader
        eyebrow="Governance"
        title="Workplace Reports"
        description={
          isAdmin
            ? "Review and investigate submitted employee incident reports."
            : "Submit confidential workplace incident reports and track status updates."
        }
        actions={
          !isAdmin && (
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="z-btn z-btn-primary z-btn-sm"
            >
              + New Report
            </button>
          )
        }
      />

      {isAdmin && stats && (
        <div className="z-panel mb-6 grid grid-cols-2 divide-y divide-[#E2E3DE] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">Total</p>
            <p className="font-heading mt-1 text-xl font-semibold tabular-nums">{totalReports}</p>
          </div>
          <div className="p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">Pending</p>
            <p className="font-heading mt-1 text-xl font-semibold tabular-nums text-[#854D0E]">
              {stats.statusStats.find((s) => s._id === "pending")?.count || 0}
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">Under Review</p>
            <p className="font-heading mt-1 text-xl font-semibold tabular-nums text-[#1E4E79]">
              {stats.statusStats.find((s) => s._id === "under_review")?.count || 0}
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">Resolved</p>
            <p className="font-heading mt-1 text-xl font-semibold tabular-nums text-[#0F5E3C]">
              {stats.statusStats.find((s) => s._id === "resolved")?.count || 0}
            </p>
          </div>
        </div>
      )}

      <div className="z-panel overflow-hidden">
        <div className="flex flex-wrap gap-1 border-b border-[#E2E3DE] bg-[#F7F7F5] px-4 pt-3">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`-mb-px flex items-center gap-2 rounded-t-md border px-4 py-2 text-sm font-medium ${
                activeTab === t.id
                  ? "border-[#E2E3DE] border-b-white bg-white text-[#0F4C45]"
                  : "border-transparent text-[#5D6775] hover:text-[#14191F]"
              }`}
            >
              <span>{t.label}</span>
              <span className="font-mono text-xs text-[#5D6775]">{t.count}</span>
            </button>
          ))}
        </div>

        {loadError && (
          <div className="m-4 rounded-md border border-[#F8C4C4] bg-[#FEF2F2] px-4 py-2.5 text-sm text-[#991B1B]">
            {loadError}
          </div>
        )}

        <div className="z-table-wrap">
          {isLoading ? (
            <div className="p-12 text-center text-sm text-[#5D6775]">Loading reports...</div>
          ) : displayReports.length === 0 ? (
            <div className="p-12 text-center text-sm text-[#5D6775]">
              {activeTab === "my-reports"
                ? "You have not filed any reports yet."
                : "No reports in this queue."}
            </div>
          ) : (
            <table className="z-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Reported Person</th>
                  <th>Reason</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Reporter</th>
                  <th className="text-right">Details</th>
                </tr>
              </thead>
              <tbody>
                {displayReports.map((report) => (
                  <tr key={report._id}>
                    <td className="font-mono text-xs text-[#4A5562]">
                      {report.createdAt && !isNaN(new Date(report.createdAt))
                        ? format(new Date(report.createdAt), "MMM d, yyyy")
                        : "—"}
                    </td>
                    <td className="font-medium text-[#14191F]">
                      {report.reportedUser?.name || "Unknown"}
                    </td>
                    <td className="capitalize text-[#4A5562]">
                      {report.reason?.replace(/_/g, " ")}
                    </td>
                    <td>
                      <span className={`${severityBadge(report.severity)} capitalize`}>
                        {report.severity}
                      </span>
                    </td>
                    <td>
                      <span className={`${statusBadge(report.status)} capitalize`}>
                        {report.status?.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="text-sm text-[#4A5562]">{reporterLabel(report)}</td>
                    <td className="text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedReport(report);
                          setUpdateData(EMPTY_UPDATE);
                          setError("");
                          setShowViewModal(true);
                        }}
                        className="z-btn z-btn-secondary z-btn-sm"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Create Report Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14191F]/45 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowCreateModal(false);
              setError("");
            }
          }}
        >
          <div className="z-panel max-h-[90vh] w-full max-w-lg overflow-y-auto p-6">
            <h2 className="font-heading text-lg font-semibold text-[#14191F]">
              File Incident Report
            </h2>

            <div className="mt-4 space-y-4">
              <div>
                <label className="z-label">Report Against *</label>
                <select
                  value={formData.reportedUserId}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, reportedUserId: e.target.value }))
                  }
                  className="z-select"
                >
                  <option value="">Select employee...</option>
                  {employees.map((emp) => (
                    <option key={emp._id} value={emp._id}>
                      {emp.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="z-label">Reason *</label>
                  <select
                    value={formData.reason}
                    onChange={(e) => setFormData((p) => ({ ...p, reason: e.target.value }))}
                    className="z-select"
                  >
                    <option value="">Select reason...</option>
                    <option value="misconduct">Misconduct</option>
                    <option value="harassment">Harassment</option>
                    <option value="performance">Performance Issues</option>
                    <option value="attendance">Attendance Issues</option>
                    <option value="policy_violation">Policy Violation</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="z-label">Severity</label>
                  <select
                    value={formData.severity}
                    onChange={(e) => setFormData((p) => ({ ...p, severity: e.target.value }))}
                    className="z-select"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="z-label">Description *</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
                  rows={4}
                  placeholder="Provide factual details of the incident..."
                  className="z-textarea"
                />
              </div>

              <div>
                <label className="z-label">Supporting Evidence (optional)</label>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  className="z-input"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onloadend = () => {
                      const type = file.type.startsWith("image/") ? "image" : "pdf";
                      setFormData((p) => ({
                        ...p,
                        evidence: [{ type, url: reader.result, name: file.name }],
                      }));
                    };
                    reader.readAsDataURL(file);
                  }}
                />
                {formData.evidence.length > 0 && (
                  <p className="mt-1 text-xs text-[#0F5E3C]">
                    Attached: {formData.evidence[0].name}
                  </p>
                )}
              </div>

              <label className="flex items-center gap-2.5 text-sm text-[#4A5562]">
                <input
                  type="checkbox"
                  checked={formData.anonymous}
                  onChange={(e) => setFormData((p) => ({ ...p, anonymous: e.target.checked }))}
                  className="h-4 w-4 accent-[#0F4C45]"
                />
                <span>Submit anonymously (omits your identity)</span>
              </label>

              {error && (
                <p className="rounded-md border border-[#F8C4C4] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-2 border-t border-[#ECECE8] pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    setError("");
                  }}
                  className="z-btn z-btn-secondary z-btn-sm"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={createReport}
                  disabled={
                    !formData.reportedUserId ||
                    !formData.reason ||
                    !formData.description ||
                    isSubmitting
                  }
                  className="z-btn z-btn-primary z-btn-sm"
                >
                  {isSubmitting ? "Submitting..." : "Submit Report"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* View Report Modal */}
      {showViewModal &&
        selectedReport &&
        (() => {
          const reporterId = getReportUserId(selectedReport.reportedBy);
          const isOwner = reporterId === currentUserId?.toString();

          return (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-[#14191F]/45 p-4"
              onClick={(e) => {
                if (e.target === e.currentTarget) {
                  setShowViewModal(false);
                  setError("");
                }
              }}
            >
              <div className="z-panel max-h-[90vh] w-full max-w-xl overflow-y-auto p-6">
                <div className="flex items-center justify-between border-b border-[#ECECE8] pb-4">
                  <h2 className="font-heading text-lg font-semibold text-[#14191F]">
                    Report Details
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setShowViewModal(false);
                      setError("");
                    }}
                    className="z-btn z-btn-ghost z-btn-sm"
                  >
                    Close
                  </button>
                </div>

                <div className="mt-4 space-y-4 text-sm">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
                        Date Filed
                      </p>
                      <p className="mt-1 font-mono text-xs text-[#14191F]">
                        {selectedReport.createdAt && !isNaN(new Date(selectedReport.createdAt))
                          ? format(new Date(selectedReport.createdAt), "MMM d, yyyy · HH:mm")
                          : "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
                        Status
                      </p>
                      <div className="mt-1">
                        <span className={`${statusBadge(selectedReport.status)} capitalize`}>
                          {selectedReport.status?.replace(/_/g, " ")}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 border-t border-[#ECECE8] pt-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
                        Filed By
                      </p>
                      <p className="mt-1 text-[#14191F]">{reporterLabel(selectedReport)}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
                        Reported Person
                      </p>
                      <p className="mt-1 font-medium text-[#14191F]">
                        {selectedReport.reportedUser?.name || "Unknown"}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 border-t border-[#ECECE8] pt-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
                        Reason
                      </p>
                      <p className="mt-1 capitalize text-[#14191F]">
                        {selectedReport.reason?.replace(/_/g, " ")}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
                        Severity
                      </p>
                      <div className="mt-1">
                        <span className={`${severityBadge(selectedReport.severity)} capitalize`}>
                          {selectedReport.severity}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-[#ECECE8] pt-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
                      Description
                    </p>
                    <p className="mt-1 leading-relaxed text-[#14191F]">
                      {selectedReport.description}
                    </p>
                  </div>

                  {selectedReport.evidence?.length > 0 && (
                    <div className="border-t border-[#ECECE8] pt-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
                        Evidence
                      </p>
                      <div className="mt-2 space-y-2">
                        {selectedReport.evidence.map((item, idx) =>
                          item.url?.startsWith("data:image") || item.type === "image" ? (
                            <img
                              key={idx}
                              src={item.url}
                              alt="Evidence"
                              className="max-h-60 rounded border border-[#E2E3DE] object-contain"
                            />
                          ) : (
                            <div
                              key={idx}
                              className="flex items-center justify-between rounded border border-[#E2E3DE] bg-[#F7F7F5] p-3"
                            >
                              <span className="text-xs font-medium text-[#14191F]">
                                {item.name || "Document (PDF)"}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const w = window.open();
                                  w?.document.write(
                                    `<iframe src="${item.url}" style="width:100%;height:100vh;border:none;"></iframe>`
                                  );
                                }}
                                className="z-btn z-btn-secondary z-btn-sm"
                              >
                                View PDF
                              </button>
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  )}

                  {selectedReport.reviewedBy && (
                    <div className="space-y-2 border-t border-[#ECECE8] pt-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
                        Resolution Notes
                      </p>
                      <p className="text-xs text-[#4A5562]">
                        Reviewed by: {selectedReport.reviewedBy?.name}
                      </p>
                      {selectedReport.reviewNotes && <p>{selectedReport.reviewNotes}</p>}
                      {selectedReport.resolution && <p>{selectedReport.resolution}</p>}
                    </div>
                  )}

                  {!isAdmin && isOwner && (
                    <div className="space-y-3 border-t border-[#ECECE8] pt-4">
                      <div className="flex items-center justify-between">
                        <h3 className="font-heading text-sm font-semibold text-[#14191F]">
                          Update Report
                        </h3>
                        {selectedReport.status !== "resolved" && (
                          <button
                            type="button"
                            onClick={() =>
                              updateReportStatus(selectedReport._id, {
                                status: "resolved",
                                reviewNotes: "Resolved by reporter",
                                resolution: "Settled",
                              })
                            }
                            className="z-btn z-btn-secondary z-btn-sm"
                          >
                            Mark Resolved
                          </button>
                        )}
                      </div>

                      <select
                        value={updateData.status}
                        onChange={(e) =>
                          setUpdateData((p) => ({ ...p, status: e.target.value }))
                        }
                        className="z-select"
                      >
                        <option value="">Select new status...</option>
                        <option value="resolved">Resolved</option>
                      </select>

                      <textarea
                        value={updateData.reviewNotes}
                        onChange={(e) =>
                          setUpdateData((p) => ({ ...p, reviewNotes: e.target.value }))
                        }
                        rows={2}
                        placeholder="Notes..."
                        className="z-textarea"
                      />

                      <textarea
                        value={updateData.resolution}
                        onChange={(e) =>
                          setUpdateData((p) => ({ ...p, resolution: e.target.value }))
                        }
                        rows={2}
                        placeholder="Resolution summary..."
                        className="z-textarea"
                      />

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => updateReportStatus(selectedReport._id)}
                          disabled={!updateData.status || isSubmitting}
                          className="z-btn z-btn-primary z-btn-sm"
                        >
                          {isSubmitting ? "Updating..." : "Update Report"}
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate("/employee/chat")}
                          className="z-btn z-btn-secondary z-btn-sm"
                        >
                          Open Team Chat
                        </button>
                      </div>
                    </div>
                  )}

                  {error && (
                    <p className="rounded-md border border-[#F8C4C4] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]">
                      {error}
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })()}
    </div>
  );
};

export default Reports;
