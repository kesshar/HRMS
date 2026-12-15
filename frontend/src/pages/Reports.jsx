import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import { format } from "date-fns";

const getUserIdFromStorage = () => {
  const stored = localStorage.getItem("userId");
  if (stored) return stored;
  const token =
    localStorage.getItem("token") || localStorage.getItem("employeeToken");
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

const STATUS_CONFIG = {
  pending: { label: "Pending", cls: "z-badge z-badge-warn" },
  under_review: { label: "Under Review", cls: "z-badge z-badge-info" },
  resolved: { label: "Resolved", cls: "z-badge z-badge-success" },
  dismissed: { label: "Dismissed", cls: "z-badge z-badge-error" },
};

const SEVERITY_CONFIG = {
  low: { label: "Low", cls: "z-badge z-badge-success" },
  medium: { label: "Medium", cls: "z-badge z-badge-warn" },
  high: { label: "High", cls: "z-badge z-badge-warn" },
  critical: { label: "Critical", cls: "z-badge z-badge-error" },
};

const EMPTY_FORM = {
  reportedUserId: "",
  reason: "",
  description: "",
  severity: "medium",
  anonymous: false,
  evidence: [],
};

const EMPTY_UPDATE = { status: "", reviewNotes: "", resolution: "" };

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
      setError("Admins cannot file employee reports.");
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
      setError("You can only update reports filed by you.");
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

  const totalReports =
    stats?.statusStats?.reduce((a, s) => a + s.count, 0) ?? 0;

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
    return report.reportedBy?.name || "Anonymous";
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A]">
            {isAdmin ? "Workplace Reports" : "Confidential Support"}
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            {isAdmin
              ? "Review and track submitted workplace concerns responsibly."
              : "Raise workplace concerns confidentially or track your submitted reports."}
          </p>
        </div>

        {!isAdmin && (
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="z-btn z-btn-primary self-start sm:self-auto"
          >
            + File a Report
          </button>
        )}
      </div>

      {/* Stats */}
      {isAdmin && stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="z-panel p-4">
            <p className="text-xs font-medium text-[#475569]">Total Reports</p>
            <p className="text-2xl font-semibold text-[#0F172A] mt-1 tabular-nums">
              {totalReports}
            </p>
          </div>
          <div className="z-panel p-4">
            <p className="text-xs font-medium text-[#475569]">Pending</p>
            <p className="text-2xl font-semibold text-[#B45309] mt-1 tabular-nums">
              {stats.statusStats.find((s) => s._id === "pending")?.count || 0}
            </p>
          </div>
          <div className="z-panel p-4">
            <p className="text-xs font-medium text-[#475569]">Under Review</p>
            <p className="text-2xl font-semibold text-[#1D4ED8] mt-1 tabular-nums">
              {stats.statusStats.find((s) => s._id === "under_review")?.count || 0}
            </p>
          </div>
          <div className="z-panel p-4">
            <p className="text-xs font-medium text-[#475569]">Resolved</p>
            <p className="text-2xl font-semibold text-[#047857] mt-1 tabular-nums">
              {stats.statusStats.find((s) => s._id === "resolved")?.count || 0}
            </p>
          </div>
        </div>
      )}

      {/* Tabs + Table */}
      <section className="z-panel overflow-hidden">
        <div
          className="flex border-b border-[#E2E8F0] bg-[#F1F5F9] px-4 pt-2 gap-1"
          role="tablist"
        >
          {tabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(t.id)}
                className={`px-4 py-2.5 text-sm font-medium rounded-t-lg border-b-2 inline-flex items-center gap-2 min-h-[42px] ${
                  active
                    ? "border-[#1D4ED8] text-[#1D4ED8] bg-white"
                    : "border-transparent text-[#475569] hover:text-[#0F172A]"
                }`}
              >
                <span>{t.label}</span>
                <span className="text-xs px-2 py-0.5 rounded bg-[#F1F5F9] text-[#475569] tabular-nums">
                  {t.count}
                </span>
              </button>
            );
          })}
        </div>

        {loadError && (
          <div
            role="alert"
            className="m-5 p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-sm text-[#B91C1C]"
          >
            {loadError}
          </div>
        )}

        <div className="overflow-x-auto">
          {isLoading ? (
            <p className="py-12 text-center text-sm text-[#475569]">
              Loading reports...
            </p>
          ) : displayReports.length === 0 ? (
            <div className="py-12 text-center px-4">
              <p className="text-sm font-medium text-[#0F172A]">No reports found</p>
              <p className="text-xs text-[#475569] mt-1">
                {activeTab === "my-reports"
                  ? "You have not submitted any reports."
                  : "No entries to display."}
              </p>
            </div>
          ) : (
            <table className="z-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Reported Person</th>
                  <th>Category</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Reporter</th>
                  <th className="text-right">Details</th>
                </tr>
              </thead>
              <tbody>
                {displayReports.map((report) => {
                  const sev = SEVERITY_CONFIG[report.severity] || {
                    label: report.severity,
                    cls: "z-badge z-badge-neutral",
                  };
                  const st = STATUS_CONFIG[report.status] || {
                    label: report.status,
                    cls: "z-badge z-badge-neutral",
                  };

                  return (
                    <tr key={report._id}>
                      <td className="tabular-nums text-[#475569]">
                        {report.createdAt && !isNaN(new Date(report.createdAt))
                          ? format(new Date(report.createdAt), "MMM d, yyyy")
                          : "—"}
                      </td>
                      <td className="font-medium text-[#0F172A]">
                        {report.reportedUser?.name || "Unknown"}
                      </td>
                      <td className="capitalize">
                        {report.reason?.replace(/_/g, " ")}
                      </td>
                      <td>
                        <span className={sev.cls}>{sev.label}</span>
                      </td>
                      <td>
                        <span className={st.cls}>{st.label}</span>
                      </td>
                      <td className="text-[#475569]">{reporterLabel(report)}</td>
                      <td className="text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedReport(report);
                            setUpdateData(EMPTY_UPDATE);
                            setError("");
                            setShowViewModal(true);
                          }}
                          className="z-btn z-btn-secondary min-h-[36px] text-xs"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Create Report Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 bg-[#0F172A]/45 flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-report-title"
        >
          <div className="bg-white border border-[#E2E8F0] rounded-lg w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 bg-[#F1F5F9] border-b border-[#E2E8F0] flex items-center justify-between">
              <h2 id="create-report-title" className="text-base font-semibold text-[#0F172A]">
                Submit Confidential Report
              </h2>
              <button
                type="button"
                onClick={() => {
                  setShowCreateModal(false);
                  setError("");
                }}
                aria-label="Close modal"
                className="w-9 h-9 rounded-lg text-[#475569] hover:bg-white flex items-center justify-center"
              >
                ×
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label htmlFor="rep-target" className="z-label">
                  Person involved <span className="text-[#B91C1C]">*</span>
                </label>
                <select
                  id="rep-target"
                  value={formData.reportedUserId}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, reportedUserId: e.target.value }))
                  }
                  className="z-input"
                >
                  <option value="">Select team member...</option>
                  {employees.map((emp) => (
                    <option key={emp._id} value={emp._id}>
                      {emp.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="rep-reason" className="z-label">
                    Category <span className="text-[#B91C1C]">*</span>
                  </label>
                  <select
                    id="rep-reason"
                    value={formData.reason}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, reason: e.target.value }))
                    }
                    className="z-input"
                  >
                    <option value="">Select category...</option>
                    <option value="misconduct">Misconduct</option>
                    <option value="harassment">Harassment</option>
                    <option value="performance">Performance Issues</option>
                    <option value="attendance">Attendance Issues</option>
                    <option value="policy_violation">Policy Violation</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="rep-severity" className="z-label">
                    Severity
                  </label>
                  <select
                    id="rep-severity"
                    value={formData.severity}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, severity: e.target.value }))
                    }
                    className="z-input"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="rep-desc" className="z-label">
                  Description <span className="text-[#B91C1C]">*</span>
                </label>
                <textarea
                  id="rep-desc"
                  value={formData.description}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, description: e.target.value }))
                  }
                  rows={4}
                  placeholder="Provide factual context about what occurred..."
                  className="z-input min-h-[100px]"
                />
              </div>

              <div>
                <label htmlFor="rep-evidence" className="z-label">
                  Supporting document (optional)
                </label>
                <input
                  id="rep-evidence"
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => {
                    const file = e.target.files[0];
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
                  className="z-input py-2"
                />
                {formData.evidence.length > 0 && (
                  <p className="text-xs text-[#047857] mt-1.5">
                    Attached: {formData.evidence[0].name}
                  </p>
                )}
              </div>

              <label className="flex items-center gap-2.5 text-sm text-[#1E293B] cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.anonymous}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, anonymous: e.target.checked }))
                  }
                  className="w-4 h-4 accent-[#1D4ED8]"
                />
                <span>Submit anonymously (omit my identity)</span>
              </label>

              {error && (
                <p
                  role="alert"
                  className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs text-[#B91C1C]"
                >
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-3 pt-3 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    setError("");
                  }}
                  className="z-btn z-btn-secondary"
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
                  className="z-btn z-btn-primary"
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
          const st = STATUS_CONFIG[selectedReport.status] || {
            label: selectedReport.status,
            cls: "z-badge z-badge-neutral",
          };
          const sev = SEVERITY_CONFIG[selectedReport.severity] || {
            label: selectedReport.severity,
            cls: "z-badge z-badge-neutral",
          };

          return (
            <div
              className="fixed inset-0 bg-[#0F172A]/45 flex items-center justify-center z-50 p-4"
              role="dialog"
              aria-modal="true"
              aria-labelledby="view-report-title"
            >
              <div className="bg-white border border-[#E2E8F0] rounded-lg w-full max-w-xl max-h-[90vh] overflow-y-auto">
                <div className="px-6 py-4 bg-[#F1F5F9] border-b border-[#E2E8F0] flex items-center justify-between">
                  <h2 id="view-report-title" className="text-base font-semibold text-[#0F172A]">
                    Report Details
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setShowViewModal(false);
                      setError("");
                    }}
                    aria-label="Close modal"
                    className="w-9 h-9 rounded-lg text-[#475569] hover:bg-white flex items-center justify-center"
                  >
                    ×
                  </button>
                </div>

                <div className="p-6 space-y-5 text-sm">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-[#475569]">Date Filed</p>
                      <p className="font-medium text-[#0F172A] mt-0.5 tabular-nums">
                        {selectedReport.createdAt &&
                        !isNaN(new Date(selectedReport.createdAt))
                          ? format(new Date(selectedReport.createdAt), "MMM d, yyyy · HH:mm")
                          : "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#475569]">Status</p>
                      <span className={`${st.cls} mt-1`}>{st.label}</span>
                    </div>
                    <div>
                      <p className="text-xs text-[#475569]">Filed By</p>
                      <p className="font-medium text-[#0F172A] mt-0.5">
                        {reporterLabel(selectedReport)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#475569]">Reported Person</p>
                      <p className="font-medium text-[#0F172A] mt-0.5">
                        {selectedReport.reportedUser?.name || "Unknown"}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#475569]">Category</p>
                      <p className="font-medium text-[#0F172A] capitalize mt-0.5">
                        {selectedReport.reason?.replace(/_/g, " ")}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#475569]">Severity</p>
                      <span className={`${sev.cls} mt-1`}>{sev.label}</span>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#E2E8F0]">
                    <p className="text-xs text-[#475569] mb-1">Description</p>
                    <p className="text-[#1E293B] leading-relaxed whitespace-pre-wrap">
                      {selectedReport.description}
                    </p>
                  </div>

                  {selectedReport.evidence?.length > 0 && (
                    <div className="pt-4 border-t border-[#E2E8F0] space-y-2">
                      <p className="text-xs text-[#475569]">Supporting Attachments</p>
                      {selectedReport.evidence.map((item, idx) =>
                        item.url?.startsWith("data:image") || item.type === "image" ? (
                          <img
                            key={idx}
                            src={item.url}
                            alt="Supporting evidence"
                            className="max-w-full rounded-lg border border-[#E2E8F0]"
                          />
                        ) : (
                          <div
                            key={idx}
                            className="flex items-center justify-between p-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]"
                          >
                            <span className="text-sm font-medium text-[#0F172A]">
                              {item.name || "Attached PDF"}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                const w = window.open();
                                if (w) {
                                  w.document.write(
                                    `<iframe src="${item.url}" style="width:100%;height:100vh;border:none;"></iframe>`
                                  );
                                }
                              }}
                              className="z-btn z-btn-secondary min-h-[36px] text-xs"
                            >
                              View PDF
                            </button>
                          </div>
                        )
                      )}
                    </div>
                  )}

                  {selectedReport.reviewedBy && (
                    <div className="pt-4 border-t border-[#E2E8F0] space-y-2">
                      <p className="text-xs text-[#475569]">
                        Reviewed by{" "}
                        <span className="font-medium text-[#0F172A]">
                          {selectedReport.reviewedBy?.name}
                        </span>
                      </p>
                      {selectedReport.reviewNotes && (
                        <p className="text-sm text-[#1E293B]">{selectedReport.reviewNotes}</p>
                      )}
                      {selectedReport.resolution && (
                        <p className="text-sm text-[#047857]">{selectedReport.resolution}</p>
                      )}
                    </div>
                  )}

                  {!isAdmin && isOwner && (
                    <div className="pt-4 border-t border-[#E2E8F0] space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-[#0F172A]">
                          Update Status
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
                            className="z-btn z-btn-emerald min-h-[36px] text-xs"
                          >
                            Mark Resolved
                          </button>
                        )}
                      </div>

                      <div>
                        <label htmlFor="upd-rep-status" className="z-label">Status</label>
                        <select
                          id="upd-rep-status"
                          value={updateData.status}
                          onChange={(e) =>
                            setUpdateData((p) => ({ ...p, status: e.target.value }))
                          }
                          className="z-input"
                        >
                          <option value="">Select status...</option>
                          <option value="resolved">Resolved</option>
                        </select>
                      </div>

                      <div>
                        <label htmlFor="upd-rep-notes" className="z-label">Notes</label>
                        <textarea
                          id="upd-rep-notes"
                          value={updateData.reviewNotes}
                          onChange={(e) =>
                            setUpdateData((p) => ({ ...p, reviewNotes: e.target.value }))
                          }
                          rows={2}
                          className="z-input min-h-[72px]"
                        />
                      </div>

                      <div>
                        <label htmlFor="upd-rep-res" className="z-label">Resolution</label>
                        <textarea
                          id="upd-rep-res"
                          value={updateData.resolution}
                          onChange={(e) =>
                            setUpdateData((p) => ({ ...p, resolution: e.target.value }))
                          }
                          rows={2}
                          className="z-input min-h-[72px]"
                        />
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => updateReportStatus(selectedReport._id)}
                          disabled={!updateData.status || isSubmitting}
                          className="z-btn z-btn-primary flex-1"
                        >
                          {isSubmitting ? "Updating..." : "Save Update"}
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate("/employee/chat")}
                          className="z-btn z-btn-secondary flex-1"
                        >
                          Open Messages
                        </button>
                      </div>
                    </div>
                  )}

                  {error && (
                    <p
                      role="alert"
                      className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs text-[#B91C1C]"
                    >
                      {error}
                    </p>
                  )}

                  <div className="pt-4 border-t border-[#E2E8F0] flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setShowViewModal(false);
                        setError("");
                      }}
                      className="z-btn z-btn-secondary"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
    </div>
  );
};

export default Reports;
