import { useState, useEffect } from "react";
import API from "../services/api";

const LEAVE_LABELS = {
  CL: "Casual Leave",
  SL: "Sick Leave",
  PL: "Earned Leave",
  LWP: "Unpaid Leave",
};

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
      alert("Unable to submit leave request. Please try again.");
    }
  };

  const today = new Date().toISOString().split("T")[0];

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A]">My Leaves</h1>
          <p className="text-sm text-[#475569] mt-1">
            View your remaining leave balances and request time off.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowApply(true)}
          className="z-btn z-btn-primary self-start sm:self-auto"
        >
          + Request Leave
        </button>
      </div>

      {loading || !data.balance ? (
        <div className="min-h-[40vh] flex items-center justify-center">
          <p className="text-sm text-[#475569]">Loading your leave balances...</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Balances */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="z-panel p-5">
              <p className="text-xs font-medium text-[#475569]">Casual Leave</p>
              <p className="text-2xl font-semibold text-[#0F172A] mt-2 tabular-nums">
                {Math.max(0, data.balance.CL_total - data.balance.CL_used)}{" "}
                <span className="text-xs font-normal text-[#475569]">days left</span>
              </p>
              <p className="text-xs text-[#475569] mt-2 tabular-nums">
                Used {data.balance.CL_used} of {data.balance.CL_total}
              </p>
            </div>

            <div className="z-panel p-5">
              <p className="text-xs font-medium text-[#475569]">Sick Leave</p>
              <p className="text-2xl font-semibold text-[#0F172A] mt-2 tabular-nums">
                {Math.max(0, data.balance.SL_total - data.balance.SL_used)}{" "}
                <span className="text-xs font-normal text-[#475569]">days left</span>
              </p>
              <p className="text-xs text-[#475569] mt-2 tabular-nums">
                Used {data.balance.SL_used} of {data.balance.SL_total}
              </p>
            </div>

            <div className="z-panel p-5">
              <p className="text-xs font-medium text-[#475569]">Earned Leave</p>
              <p className="text-2xl font-semibold text-[#0F172A] mt-2 tabular-nums">
                {Math.max(0, data.balance.PL_total - data.balance.PL_used)}{" "}
                <span className="text-xs font-normal text-[#475569]">days left</span>
              </p>
              <p className="text-xs text-[#475569] mt-2 tabular-nums">
                Used {data.balance.PL_used} of {data.balance.PL_total}
              </p>
            </div>

            <div className="p-5 bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg">
              <p className="text-xs font-medium text-[#1D4ED8]">Summary</p>
              <p className="text-2xl font-semibold text-[#0F172A] mt-2 tabular-nums">
                {data.summary?.totalTaken || 0}{" "}
                <span className="text-xs font-normal text-[#475569]">days taken</span>
              </p>
              <p className="text-xs text-[#1D4ED8] mt-2 tabular-nums">
                {data.summary?.pendingCount || 0} pending requests
              </p>
            </div>
          </div>

          {/* History Table */}
          <section className="z-panel overflow-hidden">
            <div className="px-6 py-4 bg-[#F1F5F9] border-b border-[#E2E8F0]">
              <h2 className="text-base font-semibold text-[#0F172A]">
                Leave Request History
              </h2>
            </div>

            {data.history.length === 0 ? (
              <p className="text-sm text-[#475569] text-center py-10">
                No leave requests submitted yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="z-table">
                  <thead>
                    <tr>
                      <th>Leave Type</th>
                      <th>Dates</th>
                      <th>Days</th>
                      <th>Status</th>
                      <th>Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.history.map((req) => (
                      <tr key={req._id}>
                        <td className="font-medium text-[#0F172A]">
                          {LEAVE_LABELS[req.leaveType] || req.leaveType}
                        </td>
                        <td className="tabular-nums">
                          {new Date(req.fromDate).toLocaleDateString()} –{" "}
                          {new Date(req.toDate).toLocaleDateString()}
                        </td>
                        <td className="tabular-nums">{req.totalDays}</td>
                        <td>
                          <span
                            className={`z-badge ${
                              req.status === "Approved"
                                ? "z-badge-success"
                                : req.status === "Rejected"
                                  ? "z-badge-error"
                                  : "z-badge-warn"
                            }`}
                          >
                            {req.status}
                          </span>
                        </td>
                        <td className="text-xs text-[#475569]">
                          {req.hrRemarks || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Apply Leave Modal */}
      {showApply && (
        <div
          className="fixed inset-0 bg-[#0F172A]/45 flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="apply-leave-title"
        >
          <div className="bg-white border border-[#E2E8F0] rounded-lg w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 bg-[#F1F5F9] border-b border-[#E2E8F0]">
              <h2 id="apply-leave-title" className="text-base font-semibold text-[#0F172A]">
                Request Time Off
              </h2>
              <p className="text-xs text-[#475569] mt-0.5">
                Requests within your balance will be reviewed by HR.
              </p>
            </div>

            <form onSubmit={handleApply} className="p-6 space-y-4">
              <div>
                <label htmlFor="leave-type" className="z-label">
                  Leave type
                </label>
                <select
                  id="leave-type"
                  required
                  className="z-input"
                  value={form.leaveType}
                  onChange={(e) => setForm({ ...form, leaveType: e.target.value })}
                >
                  <option value="CL">Casual Leave</option>
                  <option value="SL">Sick Leave</option>
                  <option value="PL">Earned Leave</option>
                  <option value="LWP">Unpaid Leave</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="leave-from" className="z-label">
                    From date
                  </label>
                  <input
                    id="leave-from"
                    type="date"
                    min={today}
                    required
                    className="z-input"
                    value={form.fromDate}
                    onChange={(e) => setForm({ ...form, fromDate: e.target.value })}
                  />
                </div>
                <div>
                  <label htmlFor="leave-to" className="z-label">
                    To date
                  </label>
                  <input
                    id="leave-to"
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
                <label htmlFor="leave-reason" className="z-label">
                  Reason
                </label>
                <textarea
                  id="leave-reason"
                  required
                  rows={3}
                  className="z-input min-h-[84px]"
                  placeholder="Share brief context for your request..."
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                />
              </div>

              <div className="pt-4 flex justify-end gap-3 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setShowApply(false)}
                  className="z-btn z-btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="z-btn z-btn-primary">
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
