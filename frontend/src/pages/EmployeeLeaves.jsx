import { useState, useEffect } from "react";
import API from "../services/api";
import PageHeader from "../components/PageHeader";

export default function EmployeeLeaves() {
  const [data, setData] = useState({ balance: null, history: [], summary: null });
  const [loading, setLoading] = useState(true);
  const [showApply, setShowApply] = useState(false);
  const [form, setForm] = useState({
    leaveType: "CL",
    fromDate: "",
    toDate: "",
    reason: "",
  });

  useEffect(() => {
    fetchSummary();
  }, []);

  const fetchSummary = async () => {
    try {
      setLoading(true);
      const res = await API.get("/leaves/summary");
      setData(res.data);
    } catch (error) {
      console.error("Error fetching leave summary:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleApply = async (e) => {
    e.preventDefault();
    try {
      await API.post("/leaves/apply", form);
      setShowApply(false);
      setForm({ leaveType: "CL", fromDate: "", toDate: "", reason: "" });
      fetchSummary();
    } catch {
      alert("Error applying for leave.");
    }
  };

  const today = new Date().toISOString().split("T")[0];

  const statusBadge = (status) => {
    if (status === "Approved") return "z-badge z-badge-success";
    if (status === "Rejected") return "z-badge z-badge-danger";
    return "z-badge z-badge-warning";
  };

  return (
    <div>
      <PageHeader
        eyebrow="Attendance & Pay"
        title="My Leaves"
        description="Review remaining leave balances and submit new leave requests."
        actions={
          <button
            type="button"
            onClick={() => setShowApply(true)}
            className="z-btn z-btn-primary z-btn-sm"
          >
            + Request Leave
          </button>
        }
      />

      {loading || !data.balance ? (
        <div className="flex min-h-[40vh] items-center justify-center">
          <p className="text-sm text-[#4A5562]">Loading your leave records...</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Balances Strip */}
          <div className="z-panel grid grid-cols-2 divide-y divide-[#E2E3DE] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">
                Casual Leave (CL)
              </p>
              <p className="font-heading mt-2 text-2xl font-semibold tabular-nums text-[#14191F]">
                {Math.max(0, data.balance.CL_total - data.balance.CL_used)}
                <span className="ml-1 text-xs font-normal text-[#5D6775]">left</span>
              </p>
              <p className="mt-1 text-xs text-[#5D6775]">
                Used {data.balance.CL_used} / {data.balance.CL_total}
              </p>
            </div>

            <div className="p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">
                Sick Leave (SL)
              </p>
              <p className="font-heading mt-2 text-2xl font-semibold tabular-nums text-[#14191F]">
                {Math.max(0, data.balance.SL_total - data.balance.SL_used)}
                <span className="ml-1 text-xs font-normal text-[#5D6775]">left</span>
              </p>
              <p className="mt-1 text-xs text-[#5D6775]">
                Used {data.balance.SL_used} / {data.balance.SL_total}
              </p>
            </div>

            <div className="p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">
                Privilege Leave (PL)
              </p>
              <p className="font-heading mt-2 text-2xl font-semibold tabular-nums text-[#14191F]">
                {Math.max(0, data.balance.PL_total - data.balance.PL_used)}
                <span className="ml-1 text-xs font-normal text-[#5D6775]">left</span>
              </p>
              <p className="mt-1 text-xs text-[#5D6775]">
                Used {data.balance.PL_used} / {data.balance.PL_total}
              </p>
            </div>

            <div className="bg-[#EAF3F1] p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-[#0F4C45]">
                Summary
              </p>
              <p className="font-heading mt-2 text-2xl font-semibold tabular-nums text-[#14191F]">
                {data.summary?.totalTaken ?? 0}
                <span className="ml-1 text-xs font-normal text-[#4A5562]">taken</span>
              </p>
              <p className="mt-1 text-xs text-[#0F4C45]">
                {data.summary?.pendingCount ?? 0} pending approval
              </p>
            </div>
          </div>

          {/* History Table */}
          <div className="z-panel overflow-hidden">
            <div className="border-b border-[#E2E3DE] px-6 py-4">
              <h2 className="font-heading text-base font-semibold text-[#14191F]">
                Leave Application History
              </h2>
            </div>

            {data.history.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#5D6775]">
                No leave applications submitted yet.
              </div>
            ) : (
              <div className="z-table-wrap">
                <table className="z-table">
                  <thead>
                    <tr>
                      <th>Type</th>
                      <th>Date Range</th>
                      <th>Days</th>
                      <th>Status</th>
                      <th>HR Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.history.map((req) => (
                      <tr key={req._id}>
                        <td>
                          <span className="z-badge">{req.leaveType}</span>
                        </td>
                        <td className="font-mono text-xs text-[#4A5562]">
                          {new Date(req.fromDate).toLocaleDateString()} to{" "}
                          {new Date(req.toDate).toLocaleDateString()}
                        </td>
                        <td className="font-mono tabular-nums text-[#14191F]">
                          {req.totalDays}
                        </td>
                        <td>
                          <span className={statusBadge(req.status)}>{req.status}</span>
                        </td>
                        <td className="text-xs text-[#4A5562]">
                          {req.hrRemarks || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {showApply && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14191F]/45 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowApply(false);
          }}
        >
          <div className="z-panel w-full max-w-md overflow-hidden">
            <div className="border-b border-[#E2E3DE] bg-[#F1F1EE] px-6 py-4">
              <h2 className="font-heading text-lg font-semibold text-[#14191F]">
                Request Leave
              </h2>
              <p className="mt-0.5 text-xs text-[#5D6775]">
                Requests exceeding your available balance require Leave Without Pay (LWP).
              </p>
            </div>
            <form onSubmit={handleApply} className="space-y-4 p-6">
              <div>
                <label className="z-label">Leave Type</label>
                <select
                  required
                  className="z-select"
                  value={form.leaveType}
                  onChange={(e) => setForm({ ...form, leaveType: e.target.value })}
                >
                  <option value="CL">Casual Leave (CL)</option>
                  <option value="SL">Sick Leave (SL)</option>
                  <option value="PL">Privilege Leave (PL)</option>
                  <option value="LWP">Leave Without Pay (LWP)</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="z-label">From Date</label>
                  <input
                    type="date"
                    min={today}
                    required
                    className="z-input"
                    value={form.fromDate}
                    onChange={(e) => setForm({ ...form, fromDate: e.target.value })}
                  />
                </div>
                <div>
                  <label className="z-label">To Date</label>
                  <input
                    type="date"
                    min={form.fromDate || today}
                    required
                    className="z-input"
                    value={form.toDate}
                    onChange={(e) => setForm({ ...form, toDate: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className="z-label">Reason</label>
                <textarea
                  required
                  rows={3}
                  className="z-textarea"
                  placeholder="Provide context for your request..."
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-[#ECECE8] pt-4">
                <button
                  type="button"
                  onClick={() => setShowApply(false)}
                  className="z-btn z-btn-secondary z-btn-sm"
                >
                  Cancel
                </button>
                <button type="submit" className="z-btn z-btn-primary z-btn-sm">
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
