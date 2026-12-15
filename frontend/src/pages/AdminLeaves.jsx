import { useState, useEffect, useCallback } from "react";
import API from "../services/api";

const STATUS_BADGE = {
  Approved: "z-badge z-badge-success",
  Rejected: "z-badge z-badge-error",
  Pending: "z-badge z-badge-warn",
};

const LEAVE_LABELS = {
  CL: "Casual Leave",
  SL: "Sick Leave",
  PL: "Earned Leave",
  LWP: "Unpaid Leave",
};

function PolicyField({ id, label, value, onChange }) {
  return (
    <div>
      <label htmlFor={id} className="z-label">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type="number"
          required
          min="0"
          value={value}
          onChange={onChange}
          className="z-input pr-16 tabular-nums"
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#64748B] pointer-events-none">
          days/yr
        </span>
      </div>
    </div>
  );
}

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
    if (
      !window.confirm(
        "Updating leave allowances will recalculate annual totals for all employees. Continue?"
      )
    ) {
      return;
    }
    try {
      setSavingPolicy(true);
      await API.post("/leaves/policy", policy);
      alert("Leave allowances updated.");
    } catch (err) {
      const status = err.response?.status ?? "Network Error";
      alert(`Failed to save leave allowances (${status}).`);
    } finally {
      setSavingPolicy(false);
    }
  };

  const handleUpdateStatus = async (id, status, currentStatus) => {
    if (status === "Rejected" && currentStatus === "Approved") {
      if (
        !window.confirm(
          "This leave is already approved. Declining it will restore the days to the employee's balance. Continue?"
        )
      ) {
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

  const fmt = (d) =>
    new Date(d).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="pb-5 border-b border-[#E2E8F0]">
        <h1 className="text-2xl font-semibold text-[#0F172A]">Leave Management</h1>
        <p className="text-sm text-[#475569] mt-1">
          Configure annual leave allowances and review employee time-off requests.
        </p>
      </div>

      {loading ? (
        <div className="min-h-[50vh] flex items-center justify-center">
          <div className="text-center">
            <div className="w-10 h-10 border-2 border-[#E2E8F0] border-t-[#1D4ED8] rounded-full animate-spin mx-auto" />
            <p className="mt-3 text-sm text-[#475569]">Loading leave records...</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Left column: stats + allowances */}
          <div className="space-y-5 lg:col-span-1">
            <div className="grid grid-cols-3 gap-3">
              <div className="z-panel p-3.5 text-center">
                <p className="text-xl font-semibold text-[#B45309] tabular-nums">
                  {counts.Pending}
                </p>
                <p className="text-xs text-[#475569] mt-0.5">Pending</p>
              </div>
              <div className="z-panel p-3.5 text-center">
                <p className="text-xl font-semibold text-[#047857] tabular-nums">
                  {counts.Approved}
                </p>
                <p className="text-xs text-[#475569] mt-0.5">Approved</p>
              </div>
              <div className="z-panel p-3.5 text-center">
                <p className="text-xl font-semibold text-[#B91C1C] tabular-nums">
                  {counts.Rejected}
                </p>
                <p className="text-xs text-[#475569] mt-0.5">Declined</p>
              </div>
            </div>

            <section className="z-panel overflow-hidden">
              <div className="px-5 py-4 bg-[#F1F5F9] border-b border-[#E2E8F0]">
                <h2 className="text-sm font-semibold text-[#0F172A]">
                  Annual Leave Allowances
                </h2>
                <p className="text-xs text-[#475569] mt-0.5">
                  Default yearly days per employee
                </p>
              </div>
              <form onSubmit={handlePolicySave} className="p-5 space-y-4">
                <PolicyField
                  id="policy-cl"
                  label="Casual Leave"
                  value={policy.default_CL}
                  onChange={(e) =>
                    setPolicy({ ...policy, default_CL: Number(e.target.value) })
                  }
                />
                <PolicyField
                  id="policy-sl"
                  label="Sick Leave"
                  value={policy.default_SL}
                  onChange={(e) =>
                    setPolicy({ ...policy, default_SL: Number(e.target.value) })
                  }
                />
                <PolicyField
                  id="policy-pl"
                  label="Earned / Privilege Leave"
                  value={policy.default_PL}
                  onChange={(e) =>
                    setPolicy({ ...policy, default_PL: Number(e.target.value) })
                  }
                />
                <button
                  type="submit"
                  disabled={savingPolicy}
                  className="z-btn z-btn-primary w-full"
                >
                  {savingPolicy ? "Saving..." : "Save & Apply to Team"}
                </button>
              </form>
            </section>
          </div>

          {/* Right column: leave requests */}
          <section className="lg:col-span-2 z-panel overflow-hidden">
            <div className="px-5 py-4 bg-[#F1F5F9] border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#0F172A]">
                  Employee Requests
                </h2>
                <p className="text-xs text-[#475569] mt-0.5 tabular-nums">
                  {leaves.length} total requests
                </p>
              </div>

              <div className="inline-flex rounded-lg border border-[#CBD5E1] bg-white overflow-hidden">
                {FILTERS.map((f, idx) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFilter(f)}
                    aria-pressed={filter === f}
                    className={`px-3 py-1.5 text-xs font-medium min-h-[36px] ${
                      idx > 0 ? "border-l border-[#CBD5E1]" : ""
                    } ${
                      filter === f
                        ? "bg-[#EFF6FF] text-[#1D4ED8]"
                        : "text-[#475569] hover:bg-[#F8FAFC]"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-5">
              {filtered.length === 0 ? (
                <p className="text-sm text-[#475569] text-center py-10">
                  No leave requests match this filter.
                </p>
              ) : (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                  {filtered.map((req) => (
                    <article
                      key={req._id}
                      className="border border-[#E2E8F0] rounded-lg p-4 bg-white flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-[#0F172A] truncate">
                            {req.employeeId?.name || "Team Member"}
                          </h3>
                          <p className="text-xs text-[#475569] truncate">
                            {req.employeeId?.department || req.employeeId?.email}
                          </p>
                        </div>
                        <span
                          className={
                            STATUS_BADGE[req.status] || "z-badge z-badge-neutral"
                          }
                        >
                          {req.status}
                        </span>
                      </div>

                      <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3 grid grid-cols-2 gap-2.5 text-xs">
                        <div>
                          <span className="text-[#475569] block">Type</span>
                          <span className="font-medium text-[#0F172A]">
                            {LEAVE_LABELS[req.leaveType] || req.leaveType}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#475569] block">Duration</span>
                          <span className="font-medium text-[#0F172A] tabular-nums">
                            {req.totalDays} {req.totalDays === 1 ? "day" : "days"}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#475569] block">From</span>
                          <span className="font-medium text-[#0F172A] tabular-nums">
                            {fmt(req.fromDate)}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#475569] block">To</span>
                          <span className="font-medium text-[#0F172A] tabular-nums">
                            {fmt(req.toDate)}
                          </span>
                        </div>
                        {req.reason && (
                          <div className="col-span-2 pt-2 border-t border-[#E2E8F0]">
                            <span className="text-[#475569] block">Reason</span>
                            <p className="text-[#1E293B] mt-0.5">{req.reason}</p>
                          </div>
                        )}
                      </div>

                      {req.hrRemarks && (
                        <div className="text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded px-3 py-2 text-[#475569]">
                          <strong>Remarks:</strong> {req.hrRemarks}
                        </div>
                      )}

                      <div className="flex gap-2">
                        {req.status !== "Approved" && (
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateStatus(req._id, "Approved", req.status)
                            }
                            className="z-btn z-btn-emerald flex-1 min-h-[36px] text-xs"
                          >
                            Approve
                          </button>
                        )}
                        {req.status !== "Rejected" && (
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateStatus(req._id, "Rejected", req.status)
                            }
                            className="flex-1 z-btn border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2] min-h-[36px] text-xs"
                          >
                            Decline
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
