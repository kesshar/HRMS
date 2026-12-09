import { useState, useEffect, useCallback } from "react";
import API from "../services/api";
import PageHeader from "../components/PageHeader";

const FILTERS = ["All", "Pending", "Approved", "Rejected"];

export default function AdminLeaves() {
  const [policy, setPolicy] = useState({ default_CL: 10, default_SL: 5, default_PL: 15 });
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingPolicy, setSavingPolicy] = useState(false);
  const [filter, setFilter] = useState("All");

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [policyRes, leavesRes] = await Promise.all([
        API.get("/leaves/policy"),
        API.get("/leaves/all"),
      ]);
      setPolicy(policyRes.data);
      setLeaves(Array.isArray(leavesRes.data) ? leavesRes.data : []);
    } catch (err) {
      console.error("Failed to fetch leave data:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handlePolicySave = async (e) => {
    e.preventDefault();
    if (!window.confirm("Updating policy will recalculate leave totals for ALL employees. Proceed?")) return;
    try {
      setSavingPolicy(true);
      await API.post("/leaves/policy", policy);
      alert("Policy updated and balances backfilled.");
    } catch (err) {
      const status = err.response?.status ?? "Network Error";
      alert(`Failed to save policy (${status}). Ensure the backend is running.`);
    } finally {
      setSavingPolicy(false);
    }
  };

  const handleUpdateStatus = async (id, status, currentStatus) => {
    if (status === "Rejected" && currentStatus === "Approved") {
      if (!window.confirm("This leave is already approved. Rejecting it will refund the days to the employee. Proceed?")) {
        return;
      }
    }
    const hrRemarks = window.prompt("Remarks (optional):", "");
    if (hrRemarks === null) return;

    try {
      await API.patch(`/leaves/${id}/status`, { status, hrRemarks });
      fetchData();
    } catch {
      alert("Failed to update leave status. Please try again.");
    }
  };

  const counts = leaves.reduce(
    (acc, l) => ({ ...acc, [l.status]: (acc[l.status] ?? 0) + 1 }),
    { Pending: 0, Approved: 0, Rejected: 0 }
  );

  const filtered = filter === "All" ? leaves : leaves.filter((l) => l.status === filter);

  const statusBadge = (status) => {
    if (status === "Approved") return "z-badge z-badge-success";
    if (status === "Rejected") return "z-badge z-badge-danger";
    return "z-badge z-badge-warning";
  };

  const fmt = (d) =>
    new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

  return (
    <div>
      <PageHeader
        eyebrow="Operations"
        title="Leave Management"
        description="Configure organization leave allowances and review employee leave requests."
      />

      {loading ? (
        <div className="flex min-h-[40vh] items-center justify-center">
          <div className="text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#E2E3DE] border-t-[#0F4C45]" />
            <p className="mt-3 text-sm text-[#4A5562]">Loading leave records...</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Left Panel: Counts + Global Policy */}
          <div className="space-y-4 lg:col-span-4">
            <div className="z-panel grid grid-cols-3 divide-x divide-[#E2E3DE] text-center">
              <div className="p-3.5">
                <p className="font-heading text-xl font-semibold tabular-nums text-[#854D0E]">
                  {counts.Pending}
                </p>
                <p className="text-xs text-[#5D6775]">Pending</p>
              </div>
              <div className="p-3.5">
                <p className="font-heading text-xl font-semibold tabular-nums text-[#0F5E3C]">
                  {counts.Approved}
                </p>
                <p className="text-xs text-[#5D6775]">Approved</p>
              </div>
              <div className="p-3.5">
                <p className="font-heading text-xl font-semibold tabular-nums text-[#991B1B]">
                  {counts.Rejected}
                </p>
                <p className="text-xs text-[#5D6775]">Rejected</p>
              </div>
            </div>

            <div className="z-panel overflow-hidden">
              <div className="border-b border-[#E2E3DE] bg-[#F1F1EE] px-5 py-3.5">
                <h2 className="font-heading text-sm font-semibold text-[#14191F]">
                  Global Leave Policy
                </h2>
                <p className="mt-0.5 text-xs text-[#5D6775]">
                  Saving recalculates quotas for all employees.
                </p>
              </div>

              <form onSubmit={handlePolicySave} className="space-y-4 p-5">
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label htmlFor="cl-input" className="z-label mb-0">
                      Casual Leave (CL)
                    </label>
                    <span className="font-mono text-xs text-[#5D6775]">days/yr</span>
                  </div>
                  <input
                    id="cl-input"
                    type="number"
                    required
                    min="0"
                    value={policy.default_CL}
                    onChange={(e) => setPolicy({ ...policy, default_CL: Number(e.target.value) })}
                    className="z-input"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label htmlFor="sl-input" className="z-label mb-0">
                      Sick Leave (SL)
                    </label>
                    <span className="font-mono text-xs text-[#5D6775]">days/yr</span>
                  </div>
                  <input
                    id="sl-input"
                    type="number"
                    required
                    min="0"
                    value={policy.default_SL}
                    onChange={(e) => setPolicy({ ...policy, default_SL: Number(e.target.value) })}
                    className="z-input"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label htmlFor="pl-input" className="z-label mb-0">
                      Privilege Leave (PL)
                    </label>
                    <span className="font-mono text-xs text-[#5D6775]">days/yr</span>
                  </div>
                  <input
                    id="pl-input"
                    type="number"
                    required
                    min="0"
                    value={policy.default_PL}
                    onChange={(e) => setPolicy({ ...policy, default_PL: Number(e.target.value) })}
                    className="z-input"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingPolicy}
                  className="z-btn z-btn-primary w-full"
                >
                  {savingPolicy ? "Saving..." : "Save & Apply Policy"}
                </button>
              </form>
            </div>
          </div>

          {/* Right Panel: Leave Requests Table */}
          <div className="z-panel overflow-hidden lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E3DE] px-5 py-4">
              <div>
                <h2 className="font-heading text-base font-semibold text-[#14191F]">
                  Employee Requests
                </h2>
                <p className="text-xs text-[#5D6775]">{leaves.length} total requests</p>
              </div>

              <div className="flex flex-wrap gap-1 rounded-md border border-[#E2E3DE] bg-[#F7F7F5] p-0.5">
                {FILTERS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFilter(f)}
                    className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                      filter === f
                        ? "bg-white text-[#14191F] shadow-xs"
                        : "text-[#5D6775] hover:text-[#14191F]"
                    }`}
                  >
                    {f}
                    {f !== "All" && counts[f] > 0 && ` (${counts[f]})`}
                  </button>
                ))}
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="p-12 text-center text-sm text-[#5D6775]">
                No leave requests found for this filter.
              </div>
            ) : (
              <div className="z-table-wrap">
                <table className="z-table">
                  <thead>
                    <tr>
                      <th>Employee</th>
                      <th>Type</th>
                      <th>Dates</th>
                      <th>Days</th>
                      <th>Status</th>
                      <th className="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((req) => (
                      <tr key={req._id}>
                        <td>
                          <p className="font-medium text-[#14191F]">
                            {req.employeeId?.name ?? "Unknown"}
                          </p>
                          <p className="text-xs text-[#5D6775]">
                            {req.employeeId?.department || req.employeeId?.email || "—"}
                          </p>
                          {req.reason && (
                            <p className="mt-1 max-w-xs text-xs text-[#4A5562]">
                              “{req.reason}”
                            </p>
                          )}
                          {req.hrRemarks && (
                            <p className="mt-1 text-xs text-[#991B1B]">
                              HR: {req.hrRemarks}
                            </p>
                          )}
                        </td>
                        <td>
                          <span className="z-badge">{req.leaveType}</span>
                        </td>
                        <td className="font-mono text-xs text-[#4A5562]">
                          {fmt(req.fromDate)} – {fmt(req.toDate)}
                        </td>
                        <td className="font-mono tabular-nums text-[#14191F]">
                          {req.totalDays}
                        </td>
                        <td>
                          <span className={statusBadge(req.status)}>{req.status}</span>
                        </td>
                        <td className="text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {req.status !== "Approved" && (
                              <button
                                type="button"
                                onClick={() => handleUpdateStatus(req._id, "Approved", req.status)}
                                className="z-btn z-btn-primary z-btn-sm"
                              >
                                Approve
                              </button>
                            )}
                            {req.status !== "Rejected" && (
                              <button
                                type="button"
                                onClick={() => handleUpdateStatus(req._id, "Rejected", req.status)}
                                className="z-btn z-btn-ghost z-btn-sm text-[#991B1B] hover:bg-[#FEF2F2]"
                              >
                                Reject
                              </button>
                            )}
                          </div>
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
    </div>
  );
}
