import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";
import { format, startOfMonth, endOfMonth, subMonths } from "date-fns";

const STATUS_BADGE = {
  present: "z-badge z-badge-success",
  absent: "z-badge z-badge-error",
  late: "z-badge z-badge-warn",
  half_day: "z-badge z-badge-warn",
  holiday: "z-badge z-badge-info",
  leave: "z-badge z-badge-neutral",
};

const Attendance = () => {
  const [attendance, setAttendance] = useState([]);
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [showManualModal, setShowManualModal] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [checkInTime, setCheckInTime] = useState("");
  const [checkOutTime, setCheckOutTime] = useState("");
  const [status, setStatus] = useState("present");
  const [notes, setNotes] = useState("");
  const [stats, setStats] = useState(null);
  const [location, setLocation] = useState({ latitude: null, longitude: null });
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const getLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        },
        (error) => {
          console.error("Error getting location:", error);
        }
      );
    }
  };

  const fetchTodayAttendance = async () => {
    try {
      const response = await API.get("/attendance/today");
      setTodayAttendance(response.data);
    } catch (error) {
      console.error("Error fetching today attendance:", error);
    }
  };

  const fetchMyAttendance = async (page = currentPage) => {
    try {
      const startDate = format(subMonths(new Date(), 1), "yyyy-MM-dd");
      const endDate = format(new Date(), "yyyy-MM-dd");
      const response = await API.get(
        `/attendance/my-attendance?startDate=${startDate}&endDate=${endDate}&page=${page}`
      );
      setAttendance(response.data.attendance || []);
      setTotalPages(response.data.totalPages || 1);
    } catch (error) {
      console.error("Error fetching attendance:", error);
    }
  };

  const fetchAllAttendance = async (page = currentPage) => {
    try {
      const startDate = format(subMonths(new Date(), 1), "yyyy-MM-dd");
      const endDate = format(new Date(), "yyyy-MM-dd");
      const response = await API.get(
        `/attendance/all?startDate=${startDate}&endDate=${endDate}&page=${page}`
      );
      setAttendance(response.data.attendance || []);
      setTotalPages(response.data.totalPages || 1);
    } catch (error) {
      console.error("Error fetching all attendance:", error);
    }
  };

  const fetchEmployees = async () => {
    try {
      const response = await API.get("/employees");
      setEmployees(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error("Error fetching employees:", error);
    }
  };

  const fetchStats = async () => {
    try {
      const startDate = format(startOfMonth(new Date()), "yyyy-MM-dd");
      const endDate = format(endOfMonth(new Date()), "yyyy-MM-dd");
      const response = await API.get(
        `/attendance/stats?startDate=${startDate}&endDate=${endDate}`
      );
      setStats(response.data);
    } catch (error) {
      console.error("Error fetching stats:", error);
    }
  };

  useEffect(() => {
    const init = async () => {
      const userRole = localStorage.getItem("userRole")?.toUpperCase();
      const adminFlag = userRole === "ADMIN" || userRole === "HR";
      setIsAdmin(adminFlag);

      await fetchTodayAttendance();
      if (adminFlag) {
        fetchEmployees();
        fetchAllAttendance(1);
        fetchStats();
      } else {
        fetchMyAttendance(1);
      }
      getLocation();
    };
    init();
  }, []);

  const checkIn = async () => {
    try {
      await API.post("/attendance/check-in", location);
      fetchTodayAttendance();
      if (isAdmin) fetchAllAttendance();
      else fetchMyAttendance();
    } catch (error) {
      console.error("Error checking in:", error);
    }
  };

  const checkOut = async () => {
    try {
      await API.post("/attendance/check-out", location);
      fetchTodayAttendance();
      if (isAdmin) fetchAllAttendance();
      else fetchMyAttendance();
    } catch (error) {
      console.error("Error checking out:", error);
    }
  };

  const addManualAttendance = async (e) => {
    e.preventDefault();
    try {
      const data = {
        employeeId: selectedEmployee,
        date: selectedDate,
        checkInTime,
        checkOutTime,
        status,
        notes,
      };
      await API.post("/attendance/manual", data);
      setShowManualModal(false);
      setSelectedEmployee("");
      setSelectedDate("");
      setCheckInTime("");
      setCheckOutTime("");
      setStatus("present");
      setNotes("");
      fetchAllAttendance();
    } catch (error) {
      console.error("Error adding manual attendance:", error);
    }
  };

  const handlePageChange = (nextPage) => {
    setCurrentPage(nextPage);
    if (isAdmin) fetchAllAttendance(nextPage);
    else fetchMyAttendance(nextPage);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A]">Attendance</h1>
          <p className="text-sm text-[#475569] mt-1">
            Review daily attendance logs, work hours, and manual adjustments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isAdmin && (
            <Link to="/admin/qr-attendance" className="z-btn z-btn-secondary">
              Daily Check-In
            </Link>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={() => setShowManualModal(true)}
              className="z-btn z-btn-primary"
            >
              + Add Manual Entry
            </button>
          )}
        </div>
      </div>

      {/* Today's Status */}
      <section className="z-panel p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {todayAttendance ? (
          <>
            <div className="flex flex-wrap items-center gap-6">
              <div>
                <p className="text-xs font-medium text-[#475569]">Today&apos;s Status</p>
                <span
                  className={`${
                    STATUS_BADGE[todayAttendance.status] || "z-badge z-badge-neutral"
                  } mt-1 capitalize`}
                >
                  {(todayAttendance.status || "").replace("_", " ")}
                </span>
              </div>
              {todayAttendance.checkIn && (
                <div>
                  <p className="text-xs font-medium text-[#475569]">Check In</p>
                  <p className="text-sm font-semibold text-[#0F172A] tabular-nums mt-0.5">
                    {format(new Date(todayAttendance.checkIn.time), "HH:mm")}
                  </p>
                </div>
              )}
              {todayAttendance.checkOut && (
                <div>
                  <p className="text-xs font-medium text-[#475569]">Check Out</p>
                  <p className="text-sm font-semibold text-[#0F172A] tabular-nums mt-0.5">
                    {format(new Date(todayAttendance.checkOut.time), "HH:mm")}
                  </p>
                </div>
              )}
              {todayAttendance.totalHours > 0 && (
                <div>
                  <p className="text-xs font-medium text-[#475569]">Total Hours</p>
                  <p className="text-sm font-semibold text-[#0F172A] tabular-nums mt-0.5">
                    {todayAttendance.totalHours}h
                  </p>
                </div>
              )}
            </div>

            <div className="flex gap-2.5">
              {!todayAttendance.checkIn && (
                <button type="button" onClick={checkIn} className="z-btn z-btn-emerald">
                  Check In
                </button>
              )}
              {todayAttendance.checkIn && !todayAttendance.checkOut && (
                <button type="button" onClick={checkOut} className="z-btn z-btn-danger">
                  Check Out
                </button>
              )}
            </div>
          </>
        ) : (
          <>
            <p className="text-sm text-[#475569]">No attendance entry recorded for today.</p>
            <button type="button" onClick={checkIn} className="z-btn z-btn-emerald">
              Check In
            </button>
          </>
        )}
      </section>

      {/* Monthly Stats */}
      {isAdmin && stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="z-panel p-4">
            <p className="text-xs font-medium text-[#475569]">Recorded Entries</p>
            <p className="text-2xl font-semibold text-[#0F172A] mt-1 tabular-nums">
              {stats.totalDays}
            </p>
          </div>
          <div className="z-panel p-4">
            <p className="text-xs font-medium text-[#475569]">Present</p>
            <p className="text-2xl font-semibold text-[#047857] mt-1 tabular-nums">
              {stats.stats?.find((s) => s._id === "present")?.count || 0}
            </p>
          </div>
          <div className="z-panel p-4">
            <p className="text-xs font-medium text-[#475569]">Late</p>
            <p className="text-2xl font-semibold text-[#B45309] mt-1 tabular-nums">
              {stats.stats?.find((s) => s._id === "late")?.count || 0}
            </p>
          </div>
          <div className="z-panel p-4">
            <p className="text-xs font-medium text-[#475569]">Absent</p>
            <p className="text-2xl font-semibold text-[#B91C1C] mt-1 tabular-nums">
              {stats.stats?.find((s) => s._id === "absent")?.count || 0}
            </p>
          </div>
        </div>
      )}

      {/* Attendance Table */}
      <section className="z-panel overflow-hidden">
        <div className="px-6 py-4 bg-[#F1F5F9] border-b border-[#E2E8F0]">
          <h2 className="text-base font-semibold text-[#0F172A]">
            {isAdmin ? "Team Attendance Records" : "My Attendance History"}
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="z-table">
            <thead>
              <tr>
                {isAdmin && <th>Employee</th>}
                <th>Date</th>
                <th>Check In</th>
                <th>Check Out</th>
                <th>Hours</th>
                <th>Status</th>
                {isAdmin && <th>Entry</th>}
              </tr>
            </thead>
            <tbody>
              {attendance.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 7 : 5} className="text-center py-10 text-sm text-[#475569]">
                    No attendance records found for this period.
                  </td>
                </tr>
              ) : (
                attendance.map((record) => (
                  <tr key={record._id}>
                    {isAdmin && (
                      <td>
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] flex items-center justify-center text-xs font-semibold flex-shrink-0">
                            {record.employee?.name?.charAt(0)?.toUpperCase() || "?"}
                          </div>
                          <span className="font-medium text-[#0F172A]">
                            {record.employee?.name || "Unknown"}
                          </span>
                        </div>
                      </td>
                    )}
                    <td className="tabular-nums">
                      {record.date && !isNaN(new Date(record.date))
                        ? format(new Date(record.date), "MMM dd, yyyy")
                        : "—"}
                    </td>
                    <td className="tabular-nums">
                      {record.checkIn?.time && !isNaN(new Date(record.checkIn.time))
                        ? format(new Date(record.checkIn.time), "HH:mm")
                        : "—"}
                    </td>
                    <td className="tabular-nums">
                      {record.checkOut?.time && !isNaN(new Date(record.checkOut.time))
                        ? format(new Date(record.checkOut.time), "HH:mm")
                        : "—"}
                    </td>
                    <td className="tabular-nums">
                      {record.totalHours ? `${record.totalHours}h` : "—"}
                    </td>
                    <td>
                      <span
                        className={`${
                          STATUS_BADGE[record.status] || "z-badge z-badge-neutral"
                        } capitalize`}
                      >
                        {(record.status || "").replace("_", " ")}
                      </span>
                    </td>
                    {isAdmin && (
                      <td>
                        {record.manualEntry ? (
                          <span className="z-badge z-badge-warn">Manual</span>
                        ) : (
                          <span className="text-xs text-[#475569]">Standard</span>
                        )}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-5 py-4 border-t border-[#E2E8F0] flex items-center justify-between">
            <button
              type="button"
              onClick={() => handlePageChange(Math.max(currentPage - 1, 1))}
              disabled={currentPage === 1}
              className="z-btn z-btn-secondary min-h-[36px]"
            >
              Previous
            </button>
            <span className="text-xs font-medium text-[#475569] tabular-nums">
              Page {currentPage} of {totalPages}
            </span>
            <button
              type="button"
              onClick={() => handlePageChange(Math.min(currentPage + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="z-btn z-btn-secondary min-h-[36px]"
            >
              Next
            </button>
          </div>
        )}
      </section>

      {/* Manual Entry Modal */}
      {showManualModal && (
        <div
          className="fixed inset-0 bg-[#0F172A]/45 flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="manual-att-title"
        >
          <div className="bg-white border border-[#E2E8F0] rounded-lg w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 bg-[#F1F5F9] border-b border-[#E2E8F0]">
              <h2 id="manual-att-title" className="text-base font-semibold text-[#0F172A]">
                Add Manual Attendance Entry
              </h2>
            </div>

            <form onSubmit={addManualAttendance} className="p-6 space-y-4">
              <div>
                <label htmlFor="man-emp" className="z-label">
                  Employee
                </label>
                <select
                  id="man-emp"
                  required
                  value={selectedEmployee}
                  onChange={(e) => setSelectedEmployee(e.target.value)}
                  className="z-input"
                >
                  <option value="">Select employee</option>
                  {employees.map((employee) => (
                    <option key={employee._id} value={employee._id}>
                      {employee.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="man-date" className="z-label">
                  Date
                </label>
                <input
                  id="man-date"
                  required
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="z-input"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="man-in" className="z-label">
                    Check In
                  </label>
                  <input
                    id="man-in"
                    type="datetime-local"
                    value={checkInTime}
                    onChange={(e) => setCheckInTime(e.target.value)}
                    className="z-input"
                  />
                </div>
                <div>
                  <label htmlFor="man-out" className="z-label">
                    Check Out
                  </label>
                  <input
                    id="man-out"
                    type="datetime-local"
                    value={checkOutTime}
                    onChange={(e) => setCheckOutTime(e.target.value)}
                    className="z-input"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="man-status" className="z-label">
                  Status
                </label>
                <select
                  id="man-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="z-input"
                >
                  <option value="present">Present</option>
                  <option value="absent">Absent</option>
                  <option value="late">Late</option>
                  <option value="half_day">Half Day</option>
                  <option value="holiday">Holiday</option>
                  <option value="leave">Leave</option>
                </select>
              </div>

              <div>
                <label htmlFor="man-notes" className="z-label">
                  Notes
                </label>
                <textarea
                  id="man-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  className="z-input min-h-[72px]"
                  placeholder="Optional reason or note..."
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setShowManualModal(false)}
                  className="z-btn z-btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!selectedEmployee || !selectedDate}
                  className="z-btn z-btn-primary"
                >
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Attendance;
