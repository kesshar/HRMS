import { useState, useEffect, useRef } from "react";
import html2pdf from "html2pdf.js";
import API from "../services/api";
import PageHeader from "../components/PageHeader";

export default function EmployeePayroll() {
  const [payrolls, setPayrolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSlip, setSelectedSlip] = useState(null);
  const slipRef = useRef(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await API.get("/payroll/my");
      setPayrolls(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error("Error fetching payslips:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = () => {
    const element = slipRef.current;
    if (!element || !selectedSlip) return;

    const pdfStyles = `
      * { color-scheme: light !important; font-family: Arial, sans-serif !important; }
      .text-brand { color: #0f4c45 !important; }
      .text-gray-900 { color: #14191f !important; }
      .border-brand { border-color: #0f4c45 !important; }
    `;

    const opt = {
      margin: 0.5,
      filename: `Payslip_${selectedSlip.month}_${selectedSlip.year}.pdf`,
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        onclone: (clonedDoc) => {
          const externalStyles = clonedDoc.querySelectorAll('link[rel="stylesheet"], style');
          externalStyles.forEach((s) => s.remove());

          const style = clonedDoc.createElement("style");
          style.innerHTML = pdfStyles;
          clonedDoc.head.appendChild(style);

          const allElements = clonedDoc.getElementsByTagName("*");
          for (let i = 0; i < allElements.length; i++) {
            const el = allElements[i];
            const inlineStyle = el.getAttribute("style");
            if (inlineStyle && (inlineStyle.includes("oklch") || inlineStyle.includes("color-mix"))) {
              el.setAttribute(
                "style",
                inlineStyle
                  .replace(/oklch\([^)]+\)/g, "#0f4c45")
                  .replace(/color-mix\([^)]+\)/g, "#0f4c45")
              );
            }
          }
        },
      },
      jsPDF: { unit: "in", format: "letter", orientation: "portrait" },
    };

    html2pdf().set(opt).from(element).save();
  };

  return (
    <div>
      <PageHeader
        eyebrow="Attendance & Pay"
        title="My Payslips"
        description="Inspect monthly salary statements and export downloadable PDFs."
      />

      {loading ? (
        <div className="flex min-h-[40vh] items-center justify-center">
          <p className="text-sm text-[#4A5562]">Loading payslips...</p>
        </div>
      ) : payrolls.length === 0 ? (
        <div className="z-panel p-12 text-center text-sm text-[#5D6775]">
          No payslips have been generated yet.
        </div>
      ) : (
        <div className="z-panel overflow-hidden">
          <div className="z-table-wrap">
            <table className="z-table">
              <thead>
                <tr>
                  <th>Pay Period</th>
                  <th>Working / Present</th>
                  <th>Gross Salary</th>
                  <th>Deductions</th>
                  <th>Net Pay</th>
                  <th>Status</th>
                  <th className="text-right">Statement</th>
                </tr>
              </thead>
              <tbody>
                {payrolls.map((p) => (
                  <tr key={p._id}>
                    <td className="font-medium text-[#14191F]">
                      {new Date(2000, p.month - 1, 1).toLocaleString("default", {
                        month: "long",
                      })}{" "}
                      {p.year}
                    </td>
                    <td className="font-mono text-xs text-[#4A5562]">
                      {p.presentDays} / {p.workingDays} days
                    </td>
                    <td className="font-mono tabular-nums text-[#14191F]">
                      ₹{p.grossSalary?.toLocaleString()}
                    </td>
                    <td className="font-mono tabular-nums text-[#991B1B]">
                      −₹{p.totalDeductions?.toLocaleString()}
                    </td>
                    <td className="font-mono font-semibold tabular-nums text-[#0F5E3C]">
                      ₹{p.netSalary?.toLocaleString()}
                    </td>
                    <td>
                      <span
                        className={`z-badge ${
                          p.status === "Paid" ? "z-badge-success" : "z-badge-warning"
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedSlip(p)}
                        className="z-btn z-btn-secondary z-btn-sm"
                      >
                        View Payslip
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedSlip && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14191F]/50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedSlip(null);
          }}
        >
          <div className="z-panel flex max-h-[95vh] w-full max-w-2xl flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#E2E3DE] bg-[#F1F1EE] px-6 py-3.5">
              <span className="font-heading text-sm font-semibold text-[#14191F]">
                Salary Statement
              </span>
              <button
                type="button"
                onClick={() => setSelectedSlip(null)}
                className="z-btn z-btn-ghost z-btn-sm"
              >
                Close
              </button>
            </div>

            <div className="overflow-y-auto p-6 sm:p-8" ref={slipRef}>
              <div className="mb-6 border-b border-[#E2E3DE] pb-5">
                <h2 className="font-heading text-2xl font-semibold tracking-tight text-[#14191F]">
                  PAYSLIP
                </h2>
                <p className="mt-1 text-sm text-[#4A5562]">
                  {new Date(2000, selectedSlip.month - 1, 1).toLocaleString("default", {
                    month: "long",
                  })}{" "}
                  {selectedSlip.year}
                </p>
              </div>

              <div className="mb-6 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
                    Employee
                  </p>
                  <p className="mt-1 font-semibold text-[#14191F]">
                    {selectedSlip.employeeId?.name || "N/A"}
                  </p>
                  <p className="text-[#4A5562]">{selectedSlip.employeeId?.email}</p>
                  {selectedSlip.employeeId?.designation && (
                    <p className="text-[#4A5562]">{selectedSlip.employeeId.designation}</p>
                  )}
                </div>

                <div className="sm:text-right">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
                    Attendance
                  </p>
                  <p className="mt-1 font-mono text-[#14191F]">
                    Working Days: {selectedSlip.workingDays}
                  </p>
                  <p className="font-mono text-[#14191F]">
                    Present Days: {selectedSlip.presentDays}
                  </p>
                  <p className="font-mono text-[#991B1B]">
                    LWP Days: {selectedSlip.LWP_days}
                  </p>
                </div>
              </div>

              <div className="mb-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div>
                  <h3 className="border-b-2 border-[#0F4C45] pb-2 text-xs font-semibold uppercase tracking-wider text-[#14191F]">
                    Earnings
                  </h3>
                  <div className="mt-3 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-[#4A5562]">Basic</span>
                      <span className="font-mono font-medium text-[#14191F]">
                        ₹{selectedSlip.basic?.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#4A5562]">HRA</span>
                      <span className="font-mono font-medium text-[#14191F]">
                        ₹{selectedSlip.hra?.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#4A5562]">Allowances</span>
                      <span className="font-mono font-medium text-[#14191F]">
                        ₹{selectedSlip.allowances?.toLocaleString()}
                      </span>
                    </div>
                  </div>
                  <div className="mt-3 flex justify-between border-t border-[#ECECE8] pt-3 text-sm font-semibold">
                    <span>Gross Earnings</span>
                    <span className="font-mono text-[#0F5E3C]">
                      ₹{selectedSlip.grossSalary?.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div>
                  <h3 className="border-b-2 border-[#991B1B] pb-2 text-xs font-semibold uppercase tracking-wider text-[#14191F]">
                    Deductions
                  </h3>
                  <div className="mt-3 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-[#4A5562]">Tax</span>
                      <span className="font-mono font-medium text-[#14191F]">
                        ₹{selectedSlip.tax?.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#4A5562]">PF</span>
                      <span className="font-mono font-medium text-[#14191F]">
                        ₹{selectedSlip.pf?.toLocaleString()}
                      </span>
                    </div>
                    {selectedSlip.LWP_deduction > 0 && (
                      <div className="flex justify-between">
                        <span className="text-[#991B1B]">LWP Deduction</span>
                        <span className="font-mono font-medium text-[#991B1B]">
                          ₹{selectedSlip.LWP_deduction?.toLocaleString()}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="mt-3 flex justify-between border-t border-[#ECECE8] pt-3 text-sm font-semibold">
                    <span>Total Deductions</span>
                    <span className="font-mono text-[#991B1B]">
                      ₹{selectedSlip.totalDeductions?.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-md border border-[#E2E3DE] bg-[#F7F7F5] p-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
                    Net Salary Payable
                  </p>
                  <p className="mt-0.5 text-xs text-[#5D6775]">
                    Gross Earnings minus Total Deductions
                  </p>
                </div>
                <p className="font-heading text-2xl font-semibold tabular-nums text-[#0F4C45]">
                  ₹{selectedSlip.netSalary?.toLocaleString()}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#E2E3DE] bg-[#F7F7F5] px-6 py-3.5">
              <button
                type="button"
                onClick={handleDownloadPDF}
                className="z-btn z-btn-primary z-btn-sm"
              >
                Download PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
