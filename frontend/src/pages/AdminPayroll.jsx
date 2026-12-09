import { useState, useEffect } from "react";
import API from "../services/api";
import PageHeader from "../components/PageHeader";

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
      alert("Salary structure saved");
      fetchData();
    } catch {
      alert("Error saving salary structure");
    }
  };

  const handleGenerate = async () => {
    if (!window.confirm(`Generate payroll for ${genMonth}/${genYear}?`)) return;
    try {
      const res = await API.post("/payroll/generate", { month: genMonth, year: genYear });
      alert(res.data.message);
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || "Error generating payroll");
    }
  };

  const handleMarkPaid = async (id) => {
    if (!window.confirm("Confirm payment?")) return;
    try {
      await API.patch(`/payroll/${id}/mark-paid`);
      fetchData();
    } catch {
      alert("Error updating status");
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
    <div>
      <PageHeader
        eyebrow="Compensation"
        title="Payroll Management"
        description="Configure salary structures, generate monthly payroll, and record payouts."
      />

      {loading ? (
        <div className="flex min-h-[40vh] items-center justify-center">
          <div className="text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#E2E3DE] border-t-[#0F4C45]" />
            <p className="mt-3 text-sm text-[#4A5562]">Loading payroll system...</p>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Summary Strip */}
          <div className="z-panel grid grid-cols-1 divide-y divide-[#E2E3DE] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">
                Employees Configured
              </p>
              <p className="font-heading mt-2 text-2xl font-semibold tabular-nums text-[#14191F]">
                {structures.length} <span className="text-sm font-normal text-[#5D6775]">/ {employees.length}</span>
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">
                Payrolls Generated
              </p>
              <p className="font-heading mt-2 text-2xl font-semibold tabular-nums text-[#14191F]">
                {payrolls.length}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">
                Paid Cycles
              </p>
              <p className="font-heading mt-2 text-2xl font-semibold tabular-nums text-[#0F5E3C]">
                {paidCount}{payrolls.length > 0 ? ` / ${payrolls.length}` : ""}
              </p>
            </div>
          </div>

          {/* Tab Container */}
          <div className="z-panel overflow-hidden">
            <div className="flex flex-wrap gap-1 border-b border-[#E2E3DE] bg-[#F7F7F5] px-4 pt-3" role="tablist">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`-mb-px rounded-t-md border px-4 py-2 text-sm font-medium transition-colors ${
                    activeTab === tab.id
                      ? "border-[#E2E3DE] border-b-white bg-white text-[#0F4C45]"
                      : "border-transparent text-[#5D6775] hover:text-[#14191F]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="p-6">
              {activeTab === "structures" && (
                <div className="z-table-wrap">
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
                        const struct = structures.find((s) => s.employeeId?._id === emp._id) || {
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
                          <td colSpan={7} className="py-12 text-center text-sm text-[#5D6775]">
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
                    <h2 className="font-heading text-base font-semibold text-[#14191F]">
                      Run Monthly Payroll Batch
                    </h2>
                    <p className="mt-1 text-sm text-[#4A5562]">
                      Calculates gross salary, statutory tax, PF, and pro-rata Leave Without Pay deductions.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="pay-month" className="z-label">
                        Month
                      </label>
                      <select
                        id="pay-month"
                        className="z-select"
                        value={genMonth}
                        onChange={(e) => setGenMonth(Number(e.target.value))}
                      >
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => (
                          <option key={m} value={m}>
                            {new Date(2000, m - 1, 1).toLocaleString("default", { month: "long" })}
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
                        className="z-input"
                        value={genYear}
                        onChange={(e) => setGenYear(Number(e.target.value))}
                      />
                    </div>
                  </div>

                  <div className="rounded-md border border-[#BFDBEE] bg-[#EFF6FB] p-3.5 text-xs leading-relaxed text-[#1E4E79]">
                    LWP Deduction = (Gross / 30) × Approved LWP Days. Already generated payroll entries for the same period are automatically skipped.
                  </div>

                  <button
                    type="button"
                    onClick={handleGenerate}
                    className="z-btn z-btn-primary w-full"
                  >
                    Generate Payroll Batch
                  </button>
                </div>
              )}

              {activeTab === "records" && (
                <div className="space-y-5">
                  {payrolls.length > 0 && (
                    <div className="grid grid-cols-1 gap-4 rounded-md border border-[#E2E3DE] bg-[#F7F7F5] p-4 sm:grid-cols-3">
                      <div>
                        <p className="text-xs text-[#5D6775]">Total Gross</p>
                        <p className="font-heading mt-0.5 text-lg font-semibold tabular-nums text-[#14191F]">
                          ₹{totalGross.toLocaleString("en-IN")}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-[#5D6775]">Total Net Payable</p>
                        <p className="font-heading mt-0.5 text-lg font-semibold tabular-nums text-[#0F5E3C]">
                          ₹{totalNet.toLocaleString("en-IN")}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-[#5D6775]">Total Deductions</p>
                        <p className="font-heading mt-0.5 text-lg font-semibold tabular-nums text-[#991B1B]">
                          ₹{(totalGross - totalNet).toLocaleString("en-IN")}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="z-table-wrap">
                    <table className="z-table">
                      <thead>
                        <tr>
                          <th>Employee</th>
                          <th>Period</th>
                          <th>Attendance</th>
                          <th>Gross</th>
                          <th>Deductions</th>
                          <th>Net Pay</th>
                          <th className="text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {payrolls.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="py-12 text-center text-sm text-[#5D6775]">
                              No payroll records generated yet.
                            </td>
                          </tr>
                        ) : (
                          payrolls.map((p) => (
                            <tr key={p._id}>
                              <td>
                                <p className="font-medium text-[#14191F]">
                                  {p.employeeId?.name || "Unknown"}
                                </p>
                                <p className="text-xs text-[#5D6775]">
                                  {p.employeeId?.department}
                                </p>
                              </td>
                              <td className="font-mono text-xs text-[#4A5562]">
                                {String(p.month).padStart(2, "0")}/{p.year}
                              </td>
                              <td className="font-mono text-xs text-[#4A5562]">
                                {p.presentDays}/{p.workingDays}d
                                {p.LWP_days > 0 && (
                                  <span className="ml-2 text-[#991B1B]">
                                    (LWP: {p.LWP_days})
                                  </span>
                                )}
                              </td>
                              <td className="font-mono tabular-nums text-[#14191F]">
                                ₹{p.grossSalary?.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                              </td>
                              <td className="font-mono tabular-nums text-[#991B1B]">
                                −₹{p.totalDeductions?.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                              </td>
                              <td className="font-mono font-semibold tabular-nums text-[#0F5E3C]">
                                ₹{p.netSalary?.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                              </td>
                              <td className="text-right">
                                {p.status === "Paid" ? (
                                  <span className="z-badge z-badge-success">Paid</span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleMarkPaid(p._id)}
                                    className="z-btn z-btn-secondary z-btn-sm"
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
          </div>
        </div>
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

  return (
    <tr>
      <td className="font-medium text-[#14191F]">{employee.name}</td>
      <td className="w-28">
        <input
          type="number"
          min="0"
          className="z-input py-1.5 font-mono text-xs"
          value={form.basic}
          onChange={(e) => setForm({ ...form, basic: Number(e.target.value) })}
        />
      </td>
      <td className="w-28">
        <input
          type="number"
          min="0"
          className="z-input py-1.5 font-mono text-xs"
          value={form.hra}
          onChange={(e) => setForm({ ...form, hra: Number(e.target.value) })}
        />
      </td>
      <td className="w-28">
        <input
          type="number"
          min="0"
          className="z-input py-1.5 font-mono text-xs"
          value={form.allowances}
          onChange={(e) => setForm({ ...form, allowances: Number(e.target.value) })}
        />
      </td>
      <td className="w-24">
        <input
          type="number"
          min="0"
          max="100"
          className="z-input py-1.5 font-mono text-xs"
          value={form.taxPercent}
          onChange={(e) => setForm({ ...form, taxPercent: Number(e.target.value) })}
        />
      </td>
      <td className="w-28">
        <input
          type="number"
          min="0"
          className="z-input py-1.5 font-mono text-xs"
          value={form.pf}
          onChange={(e) => setForm({ ...form, pf: Number(e.target.value) })}
        />
      </td>
      <td className="text-right">
        <button
          type="button"
          onClick={() => onSave(employee._id, form)}
          className="z-btn z-btn-primary z-btn-sm"
        >
          Save
        </button>
      </td>
    </tr>
  );
}
