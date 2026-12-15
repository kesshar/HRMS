import { useState, useEffect, useRef } from "react";
import API from "../services/api";
import html2pdf from "html2pdf.js";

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
    if (!element) return;

    const pdfStyles = `
      * { color-scheme: light !important; font-family: Arial, sans-serif !important; }
      .pdf-accent { color: #1D4ED8 !important; }
      .pdf-dark { color: #0F172A !important; }
      .pdf-green { color: #047857 !important; }
      .pdf-red { color: #B91C1C !important; }
    `;

    const opt = {
      margin: 0.5,
      filename: `Payslip_${selectedSlip.month}_${selectedSlip.year}.pdf`,
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        onclone: (clonedDoc) => {
          const externalStyles = clonedDoc.querySelectorAll(
            'link[rel="stylesheet"], style'
          );
          externalStyles.forEach((s) => s.remove());

          const style = clonedDoc.createElement("style");
          style.innerHTML = pdfStyles;
          clonedDoc.head.appendChild(style);

          const allElements = clonedDoc.getElementsByTagName("*");
          for (let i = 0; i < allElements.length; i += 1) {
            const el = allElements[i];
            const inlineStyle = el.getAttribute("style");
            if (
              inlineStyle &&
              (inlineStyle.includes("oklch") || inlineStyle.includes("color-mix"))
            ) {
              el.setAttribute(
                "style",
                inlineStyle
                  .replace(/oklch\([^)]+\)/g, "#1D4ED8")
                  .replace(/color-mix\([^)]+\)/g, "#1D4ED8")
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
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="pb-5 border-b border-[#E2E8F0]">
        <h1 className="text-2xl font-semibold text-[#0F172A]">My Payslips</h1>
        <p className="text-sm text-[#475569] mt-1">
          Review your monthly salary statements and download PDF copies.
        </p>
      </div>

      {loading ? (
        <div className="min-h-[40vh] flex items-center justify-center">
          <p className="text-sm text-[#475569]">Loading payslips...</p>
        </div>
      ) : payrolls.length === 0 ? (
        <div className="z-panel p-10 text-center text-sm text-[#475569]">
          No payslips have been generated yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {payrolls.map((p) => (
            <article key={p._id} className="z-panel p-5 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-[#0F172A]">
                    {new Date(2000, p.month - 1, 1).toLocaleString("default", {
                      month: "long",
                    })}{" "}
                    {p.year}
                  </h2>
                  <p className="text-sm text-[#475569] mt-1 tabular-nums">
                    Net pay:{" "}
                    <span className="font-semibold text-[#0F172A]">
                      ₹{p.netSalary?.toLocaleString("en-IN")}
                    </span>
                  </p>
                </div>
                <span
                  className={`z-badge ${
                    p.status === "Paid" ? "z-badge-success" : "z-badge-warn"
                  }`}
                >
                  {p.status}
                </span>
              </div>

              <div className="pt-3 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setSelectedSlip(p)}
                  className="z-btn z-btn-secondary w-full"
                >
                  View Breakdown
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Payslip Modal */}
      {selectedSlip && (
        <div
          className="fixed inset-0 bg-[#0F172A]/45 flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="payslip-modal-title"
        >
          <div className="bg-white border border-[#E2E8F0] rounded-lg w-full max-w-2xl overflow-hidden flex flex-col max-h-[92vh]">
            <div className="px-6 py-4 bg-[#F1F5F9] border-b border-[#E2E8F0] flex items-center justify-between">
              <h2 id="payslip-modal-title" className="text-base font-semibold text-[#0F172A]">
                Salary Statement
              </h2>
              <button
                type="button"
                onClick={() => setSelectedSlip(null)}
                aria-label="Close salary statement"
                className="w-9 h-9 rounded-lg text-[#475569] hover:bg-white flex items-center justify-center"
              >
                ×
              </button>
            </div>

            <div className="overflow-y-auto p-6 sm:p-8" ref={slipRef}>
              <div className="text-center pb-5 mb-6 border-b border-[#E2E8F0]">
                <h3 className="text-xl font-semibold text-[#0F172A] pdf-dark">
                  PAYSLIP
                </h3>
                <p className="text-sm text-[#475569] mt-1">
                  {new Date(2000, selectedSlip.month - 1, 1).toLocaleString(
                    "default",
                    { month: "long" }
                  )}{" "}
                  {selectedSlip.year}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm mb-6">
                <div>
                  <p className="text-xs text-[#475569]">Employee</p>
                  <p className="font-semibold text-[#0F172A] mt-0.5 pdf-dark">
                    {selectedSlip.employeeId?.name || "N/A"}
                  </p>
                  <p className="text-xs text-[#475569] mt-0.5">
                    {selectedSlip.employeeId?.email}
                  </p>
                  {selectedSlip.employeeId?.designation && (
                    <p className="text-xs text-[#475569]">
                      {selectedSlip.employeeId.designation}
                    </p>
                  )}
                </div>
                <div className="sm:text-right tabular-nums">
                  <p className="text-xs text-[#475569]">Attendance Summary</p>
                  <p className="text-sm font-medium text-[#0F172A] mt-0.5">
                    Working days: {selectedSlip.workingDays}
                  </p>
                  <p className="text-sm font-medium text-[#0F172A]">
                    Present days: {selectedSlip.presentDays}
                  </p>
                  <p className="text-sm font-medium text-[#B91C1C] pdf-red">
                    Unpaid leave: {selectedSlip.LWP_days}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] pdf-accent border-b border-[#1D4ED8] pb-2 mb-3">
                    Earnings
                  </h4>
                  <div className="space-y-2 text-sm tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-[#475569]">Basic</span>
                      <span className="font-medium text-[#0F172A]">
                        ₹{selectedSlip.basic?.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#475569]">HRA</span>
                      <span className="font-medium text-[#0F172A]">
                        ₹{selectedSlip.hra?.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#475569]">Allowances</span>
                      <span className="font-medium text-[#0F172A]">
                        ₹{selectedSlip.allowances?.toLocaleString()}
                      </span>
                    </div>
                  </div>
                  <div className="flex justify-between mt-3 pt-3 border-t border-[#E2E8F0] text-sm tabular-nums">
                    <span className="font-semibold text-[#0F172A]">Gross Earnings</span>
                    <span className="font-semibold text-[#047857] pdf-green">
                      ₹{selectedSlip.grossSalary?.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#B91C1C] pdf-red border-b border-[#DC2626] pb-2 mb-3">
                    Deductions
                  </h4>
                  <div className="space-y-2 text-sm tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-[#475569]">Tax</span>
                      <span className="font-medium text-[#0F172A]">
                        ₹{selectedSlip.tax?.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#475569]">Provident Fund</span>
                      <span className="font-medium text-[#0F172A]">
                        ₹{selectedSlip.pf?.toLocaleString()}
                      </span>
                    </div>
                    {selectedSlip.LWP_deduction > 0 && (
                      <div className="flex justify-between">
                        <span className="text-[#B91C1C]">Unpaid Leave</span>
                        <span className="font-medium text-[#B91C1C]">
                          ₹{selectedSlip.LWP_deduction?.toLocaleString()}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="flex justify-between mt-3 pt-3 border-t border-[#E2E8F0] text-sm tabular-nums">
                    <span className="font-semibold text-[#0F172A]">Total Deductions</span>
                    <span className="font-semibold text-[#B91C1C] pdf-red">
                      ₹{selectedSlip.totalDeductions?.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-[#F8FAFC] border border-[#E2E8F0] p-5 rounded-lg flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#475569]">
                    Net Salary Payable
                  </p>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Gross earnings minus total deductions
                  </p>
                </div>
                <p className="text-2xl sm:text-3xl font-semibold text-[#1D4ED8] pdf-accent tabular-nums">
                  ₹{selectedSlip.netSalary?.toLocaleString()}
                </p>
              </div>
            </div>

            <div className="px-6 py-4 bg-[#F8FAFC] border-t border-[#E2E8F0] flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedSlip(null)}
                className="z-btn z-btn-secondary"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleDownloadPDF}
                className="z-btn z-btn-primary"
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
