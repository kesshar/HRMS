import { useState, useEffect } from "react";
import API from "../services/api";

export default function AdminPayroll() {
  const [employees, setEmployees] = useState([]);
  const [structures, setStructures] = useState([]);
  const [payrolls, setPayrolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("structures");
  const [genMonth, setGenMonth] = useState(new Date().getMonth() + 1);
  const [genYear, setGenYear] = useState(new Date().getFullYear());

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [empRes, structRes, payRes] = await Promise.all([
        API.get("/employees"),
        API.get("/payroll/structure"),
        API.get("/payroll/all"),
      ]);
      setEmployees(Array.isArray(empRes.data) ? empRes.data : []);
      setStructures(Array.isArray(structRes.data) ? structRes.data : []);
      setPayrolls(Array.isArray(payRes.data) ? payRes.data : []);
    } catch (error) {
      console.error("Error fetching payroll data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveStructure = async (employeeId, form) => {
    try {
      await API.post("/payroll/structure", { employeeId, ...form });
      alert("Salary structure saved.");
      fetchData();
    } catch {
      alert("Error saving salary structure.");
    }
  };

  const handleGenerate = async () => {
    if (!window.confirm(`Generate monthly payroll for ${genMonth}/${genYear}?`)) return;
    try {
      const res = await API.post("/payroll/generate", { month: genMonth, year: genYear });
      alert(res.data.message);
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || "Error generating payroll");
    }
  };

  const handleMarkPaid = async (id) => {
    if (!window.confirm("Mark this payroll entry as paid?")) return;
    try {
      await API.patch(`/payroll/${id}/mark-paid`);
      fetchData();
    } catch {
      alert("Error updating payout status");
    }
  };

  const totalGross = payrolls.reduce((s, p) => s + (p.grossSalary || 0), 0);
  const totalNet = payrolls.reduce((s, p) => s + (p.netSalary || 0), 0);
  const paidCount = payrolls.filter((p) => p.status === "Paid").length;

  const tabs = [
    { id: "structures", label: "Salary Structures" },
    { id: "generate", label: "Run Payroll" },
    { id: "records", label: "Payroll Records" },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A]">Payroll</h1>
          <p className="text-sm text-[#475569] mt-1">
            Configure salary components, prepare monthly payroll, and record payouts.
          </p>
        </div>
        <p className="text-xs text-[#475569]">
          {new Date().toLocaleDateString("en-IN", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </p>
      </div>

      {loading ? (
        <div className="min-h-[50vh] flex items-center justify-center">
          <div className="text-center">
            <div className="w-10 h-10 border-2 border-[#E2E8F0] border-t-[#1D4ED8] rounded-full animate-spin mx-auto" />
            <p className="mt-3 text-sm text-[#475569]">Loading payroll...</p>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="z-panel p-5">
              <p className="text-xs font-medium text-[#475569]">Employees</p>
              <p className="text-2xl font-semibold text-[#0F172A] mt-1 tabular-nums">
                {employees.length}
              </p>
            </div>
            <div className="z-panel p-5">
              <p className="text-xs font-medium text-[#475569]">Payrolls Processed</p>
              <p className="text-2xl font-semibold text-[#1D4ED8] mt-1 tabular-nums">
                {payrolls.length}
              </p>
            </div>
            <div className="z-panel p-5">
              <p className="text-xs font-medium text-[#475569]">Marked as Paid</p>
              <p className="text-2xl font-semibold text-[#047857] mt-1 tabular-nums">
                {paidCount}
                {payrolls.length > 0 && (
                  <span className="text-sm font-normal text-[#475569] ml-1">
                    / {payrolls.length}
                  </span>
                )}
              </p>
            </div>
          </div>

          <section className="z-panel overflow-hidden">
            <div
              className="flex flex-wrap border-b border-[#E2E8F0] bg-[#F1F5F9] px-4 pt-2 gap-1"
              role="tablist"
            >
              {tabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-4 py-2.5 text-sm font-medium rounded-t-lg border-b-2 transition-colors min-h-[42px] ${
                      active
                        ? "border-[#1D4ED8] text-[#1D4ED8] bg-white"
                        : "border-transparent text-[#475569] hover:text-[#0F172A]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="p-6">
              {activeTab === "structures" && (
                <div className="overflow-x-auto">
                  <table className="z-table">
                    <thead>
                      <tr>
                        <th>Employee</th>
                        <th>Basic (₹)</th>
                        <th>HRA (₹)</th>
                        <th>Allowances (₹)</th>
                        <th>Tax %</th>
                        <th>PF (₹)</th>
                        <th className="text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {employees.map((emp) => {
                        const struct = structures.find(
                          (s) => s.employeeId?._id === emp._id
                        ) || {
                          basic: 0,
                          hra: 0,
                          allowances: 0,
                          taxPercent: 0,
                          pf: 0,
                        };
                        return (
                          <StructureRow
                            key={emp._id}
                            employee={emp}
                            initial={struct}
                            onSave={handleSaveStructure}
                          />
                        );
                      })}
                      {employees.length === 0 && (
                        <tr>
                          <td colSpan="7" className="text-center py-10 text-sm text-[#475569]">
                            No employees found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {activeTab === "generate" && (
                <div className="max-w-md space-y-4">
                  <div>
                    <h2 className="text-base font-semibold text-[#0F172A]">
                      Prepare Monthly Payroll
                    </h2>
                    <p className="text-sm text-[#475569] mt-0.5">
                      Select the pay period to compute monthly salary statements.
                    </p>
                  </div>

                  <div>
                    <label htmlFor="pay-month" className="z-label">
                      Month
                    </label>
                    <select
                      id="pay-month"
                      className="z-input"
                      value={genMonth}
                      onChange={(e) => setGenMonth(Number(e.target.value))}
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => (
                        <option key={m} value={m}>
                          {new Date(2000, m - 1, 1).toLocaleString("default", {
                            month: "long",
                          })}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="pay-year" className="z-label">
                      Year
                    </label>
                    <input
                      id="pay-year"
                      type="number"
                      className="z-input tabular-nums"
                      value={genYear}
                      onChange={(e) => setGenYear(Number(e.target.value))}
                    />
                  </div>

                  <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg p-3.5 text-xs text-[#1D4ED8] leading-relaxed">
                    Monthly pay combines configured salary components with
                    recorded attendance, statutory deductions, and approved
                    unpaid leave days.
                  </div>

                  <button
                    type="button"
                    onClick={handleGenerate}
                    className="z-btn z-btn-primary w-full"
                  >
                    Generate Monthly Payroll
                  </button>
                </div>
              )}

              {activeTab === "records" && (
                <div className="space-y-5">
                  {payrolls.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
                        <p className="text-xs text-[#475569]">Total Gross</p>
                        <p className="text-lg font-semibold text-[#0F172A] mt-0.5 tabular-nums">
                          ₹{totalGross.toLocaleString("en-IN")}
                        </p>
                      </div>
                      <div className="p-4 bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg">
                        <p className="text-xs text-[#047857]">Total Net Pay</p>
                        <p className="text-lg font-semibold text-[#047857] mt-0.5 tabular-nums">
                          ₹{totalNet.toLocaleString("en-IN")}
                        </p>
                      </div>
                      <div className="p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-lg">
                        <p className="text-xs text-[#B91C1C]">Total Deductions</p>
                        <p className="text-lg font-semibold text-[#B91C1C] mt-0.5 tabular-nums">
                          ₹{(totalGross - totalNet).toLocaleString("en-IN")}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="overflow-x-auto">
                    <table className="z-table">
                      <thead>
                        <tr>
                          <th>Employee</th>
                          <th>Period</th>
                          <th>Attendance</th>
                          <th>Gross</th>
                          <th>Deductions</th>
                          <th>Net Pay</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {payrolls.length === 0 ? (
                          <tr>
                            <td colSpan="7" className="text-center py-10 text-sm text-[#475569]">
                              No payroll records generated yet.
                            </td>
                          </tr>
                        ) : (
                          payrolls.map((p) => (
                            <tr key={p._id}>
                              <td>
                                <p className="font-medium text-[#0F172A]">
                                  {p.employeeId?.name || "Unknown"}
                                </p>
                                <p className="text-xs text-[#475569]">
                                  {p.employeeId?.department}
                                </p>
                              </td>
                              <td className="tabular-nums">
                                <span className="z-badge z-badge-neutral">
                                  {String(p.month).padStart(2, "0")}/{p.year}
                                </span>
                              </td>
                              <td className="text-xs tabular-nums">
                                <p className="font-medium text-[#0F172A]">
                                  {p.presentDays} / {p.workingDays} days
                                </p>
                                {p.LWP_days > 0 && (
                                  <p className="text-[#B91C1C] mt-0.5">
                                    Unpaid leave: {p.LWP_days}d
                                  </p>
                                )}
                              </td>
                              <td className="tabular-nums">
                                ₹{p.grossSalary?.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                              </td>
                              <td className="text-[#B91C1C] tabular-nums">
                                −₹{p.totalDeductions?.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                              </td>
                              <td className="font-semibold text-[#047857] tabular-nums">
                                ₹{p.netSalary?.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                              </td>
                              <td>
                                {p.status === "Paid" ? (
                                  <span className="z-badge z-badge-success">Paid</span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleMarkPaid(p._id)}
                                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] hover:bg-[#DBEAFE] min-h-[36px]"
                                  >
                                    Mark Paid
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function StructureRow({ employee, initial, onSave }) {
  const [form, setForm] = useState({
    basic: initial.basic || 0,
    hra: initial.hra || 0,
    allowances: initial.allowances || 0,
    taxPercent: initial.taxPercent || 0,
    pf: initial.pf || 0,
  });

  const inputClass =
    "z-input py-1.5 min-h-[36px] min-w-[90px] tabular-nums";

  return (
    <tr>
      <td className="font-medium text-[#0F172A]">{employee.name}</td>
      <td>
        <input
          type="number"
          min="0"
          aria-label={`Basic salary for ${employee.name}`}
          className={inputClass}
          value={form.basic}
          onChange={(e) => setForm({ ...form, basic: Number(e.target.value) })}
        />
      </td>
      <td>
        <input
          type="number"
          min="0"
          aria-label={`HRA for ${employee.name}`}
          className={inputClass}
          value={form.hra}
          onChange={(e) => setForm({ ...form, hra: Number(e.target.value) })}
        />
      </td>
      <td>
        <input
          type="number"
          min="0"
          aria-label={`Allowances for ${employee.name}`}
          className={inputClass}
          value={form.allowances}
          onChange={(e) => setForm({ ...form, allowances: Number(e.target.value) })}
        />
      </td>
      <td>
        <input
          type="number"
          min="0"
          max="100"
          aria-label={`Tax percentage for ${employee.name}`}
          className="z-input py-1.5 min-h-[36px] min-w-[70px] tabular-nums"
          value={form.taxPercent}
          onChange={(e) => setForm({ ...form, taxPercent: Number(e.target.value) })}
        />
      </td>
      <td>
        <input
          type="number"
          min="0"
          aria-label={`PF for ${employee.name}`}
          className={inputClass}
          value={form.pf}
          onChange={(e) => setForm({ ...form, pf: Number(e.target.value) })}
        />
      </td>
      <td className="text-right">
        <button
          type="button"
          onClick={() => onSave(employee._id, form)}
          className="z-btn z-btn-primary min-h-[36px] text-xs"
        >
          Save
        </button>
      </td>
    </tr>
  );
}
