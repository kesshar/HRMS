import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { format, startOfMonth, endOfMonth, subMonths } from "date-fns";
import API from "../services/api";
import PageHeader from "../components/PageHeader";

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

  const fetchMyAttendance = async () => {
    try {
      const startDate = format(subMonths(new Date(), 1), "yyyy-MM-dd");
      const endDate = format(new Date(), "yyyy-MM-dd");
      const response = await API.get(
        `/attendance/my-attendance?startDate=${startDate}&endDate=${endDate}`
      );
      setAttendance(response.data.attendance || []);
      setTotalPages(response.data.totalPages || 1);
    } catch (error) {
      console.error("Error fetching attendance:", error);
    }
  };

  const fetchAllAttendance = async () => {
    try {
      const startDate = format(subMonths(new Date(), 1), "yyyy-MM-dd");
      const endDate = format(new Date(), "yyyy-MM-dd");
      const response = await API.get(
        `/attendance/all?startDate=${startDate}&endDate=${endDate}`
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
    const userRole = localStorage.getItem("userRole")?.toUpperCase();
    const admin = userRole === "ADMIN" || userRole === "HR";
    const initTimer = setTimeout(() => {
      setIsAdmin(admin);
      fetchTodayAttendance();
      fetchMyAttendance();
      if (admin) {
        fetchEmployees();
        fetchAllAttendance();
        fetchStats();
      }
      getLocation();
    }, 0);
    return () => clearTimeout(initTimer);
  }, []);

  const checkIn = async () => {
    try {
      await API.post("/attendance/check-in", location);
      fetchTodayAttendance();
      fetchMyAttendance();
    } catch (error) {
      console.error("Error checking in:", error);
    }
  };

  const checkOut = async () => {
    try {
      await API.post("/attendance/check-out", location);
      fetchTodayAttendance();
      fetchMyAttendance();
    } catch (error) {
      console.error("Error checking out:", error);
    }
  };

  const addManualAttendance = async () => {
    try {
      await API.post("/attendance/manual", {
        employeeId: selectedEmployee,
        date: selectedDate,
        checkInTime,
        checkOutTime,
        status,
        notes,
      });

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

  const statusBadge = (s) => {
    if (s === "present") return "z-badge z-badge-success";
    if (s === "absent") return "z-badge z-badge-danger";
    if (s === "late" || s === "half_day") return "z-badge z-badge-warning";
    return "z-badge z-badge-info";
  };

  return (
    <div>
      <PageHeader
        eyebrow="Attendance"
        title="Attendance Management"
        description="Inspect check-in logs and record manual attendance entries."
        actions={
          isAdmin && (
            <>
              <Link to="/admin/qr-attendance" className="z-btn z-btn-secondary z-btn-sm">
                Attendance Window
              </Link>
              <button
                type="button"
                onClick={() => setShowManualModal(true)}
                className="z-btn z-btn-primary z-btn-sm"
              >
                + Manual Entry
              </button>
            </>
          )
        }
      />

      {/* Today's Card */}
      <div className="z-panel mb-6 flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-heading text-base font-semibold text-[#14191F]">
            Today&apos;s Attendance
          </h2>
          {todayAttendance ? (
            <div className="mt-2 flex flex-wrap items-center gap-4 text-sm">
              <span className={statusBadge(todayAttendance.status)}>
                {todayAttendance.status.replace("_", " ")}
              </span>
              {todayAttendance.checkIn && (
                <span className="font-mono text-xs text-[#4A5562]">
                  In: {format(new Date(todayAttendance.checkIn.time), "HH:mm")}
                </span>
              )}
              {todayAttendance.checkOut && (
                <span className="font-mono text-xs text-[#4A5562]">
                  Out: {format(new Date(todayAttendance.checkOut.time), "HH:mm")}
                </span>
              )}
              {todayAttendance.totalHours > 0 && (
                <span className="font-mono text-xs text-[#14191F]">
                  {todayAttendance.totalHours}h total
                </span>
              )}
            </div>
          ) : (
            <p className="mt-1 text-sm text-[#5D6775]">No attendance recorded for today.</p>
          )}
        </div>

        <div className="flex gap-2">
          {(!todayAttendance || !todayAttendance.checkIn) && (
            <button type="button" onClick={checkIn} className="z-btn z-btn-primary z-btn-sm">
              Check In
            </button>
          )}
          {todayAttendance?.checkIn && !todayAttendance?.checkOut && (
            <button type="button" onClick={checkOut} className="z-btn z-btn-danger z-btn-sm">
              Check Out
            </button>
          )}
        </div>
      </div>

      {/* Stats Strip */}
      {isAdmin && stats && (
        <div className="z-panel mb-6 grid grid-cols-2 divide-y divide-[#E2E3DE] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">Total Days</p>
            <p className="font-heading mt-1 text-xl font-semibold tabular-nums">{stats.totalDays}</p>
          </div>
          <div className="p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">Present</p>
            <p className="font-heading mt-1 text-xl font-semibold tabular-nums text-[#0F5E3C]">
              {stats.stats.find((s) => s._id === "present")?.count || 0}
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">Late</p>
            <p className="font-heading mt-1 text-xl font-semibold tabular-nums text-[#854D0E]">
              {stats.stats.find((s) => s._id === "late")?.count || 0}
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-[#5D6775]">Absent</p>
            <p className="font-heading mt-1 text-xl font-semibold tabular-nums text-[#991B1B]">
              {stats.stats.find((s) => s._id === "absent")?.count || 0}
            </p>
          </div>
        </div>
      )}

      {/* Attendance Table */}
      <div className="z-panel overflow-hidden">
        <div className="border-b border-[#E2E3DE] px-6 py-4">
          <h2 className="font-heading text-base font-semibold text-[#14191F]">
            {isAdmin ? "Organization Attendance Log" : "My Attendance History"}
          </h2>
        </div>

        <div className="z-table-wrap">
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
              {attendance.map((record) => (
                <tr key={record._id}>
                  {isAdmin && (
                    <td className="font-medium text-[#14191F]">
                      {record.employee?.name || "Unknown"}
                    </td>
                  )}
                  <td className="font-mono text-xs text-[#4A5562]">
                    {record.date && !isNaN(new Date(record.date))
                      ? format(new Date(record.date), "MMM dd, yyyy")
                      : "—"}
                  </td>
                  <td className="font-mono text-xs text-[#14191F]">
                    {record.checkIn?.time && !isNaN(new Date(record.checkIn.time))
                      ? format(new Date(record.checkIn.time), "HH:mm")
                      : "—"}
                  </td>
                  <td className="font-mono text-xs text-[#14191F]">
                    {record.checkOut?.time && !isNaN(new Date(record.checkOut.time))
                      ? format(new Date(record.checkOut.time), "HH:mm")
                      : "—"}
                  </td>
                  <td className="font-mono text-xs text-[#4A5562]">
                    {record.totalHours ? `${record.totalHours}h` : "—"}
                  </td>
                  <td>
                    <span className={`${statusBadge(record.status)} capitalize`}>
                      {record.status.replace("_", " ")}
                    </span>
                  </td>
                  {isAdmin && (
                    <td>
                      {record.manualEntry ? (
                        <span className="z-badge z-badge-warning">Manual</span>
                      ) : (
                        <span className="text-xs text-[#5D6775]">System</span>
                      )}
                    </td>
                  )}
                </tr>
              ))}
              {attendance.length === 0 && (
                <tr>
                  <td colSpan={isAdmin ? 7 : 5} className="py-10 text-center text-sm text-[#5D6775]">
                    No attendance records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-[#E2E3DE] px-6 py-3 text-xs">
            <button
              type="button"
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="z-btn z-btn-secondary z-btn-sm"
            >
              Previous
            </button>
            <span className="text-[#5D6775]">
              Page {currentPage} of {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="z-btn z-btn-secondary z-btn-sm"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Manual Entry Modal */}
      {showManualModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14191F]/45 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowManualModal(false);
          }}
        >
          <div className="z-panel w-full max-w-md p-6">
            <h3 className="font-heading text-lg font-semibold text-[#14191F]">
              Add Manual Attendance
            </h3>
            <div className="mt-4 space-y-4">
              <div>
                <label className="z-label">Employee</label>
                <select
                  value={selectedEmployee}
                  onChange={(e) => setSelectedEmployee(e.target.value)}
                  className="z-select"
                >
                  <option value="">Select Employee</option>
                  {employees.map((employee) => (
                    <option key={employee._id} value={employee._id}>
                      {employee.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="z-label">Date</label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="z-input"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="z-label">Check In</label>
                  <input
                    type="datetime-local"
                    value={checkInTime}
                    onChange={(e) => setCheckInTime(e.target.value)}
                    className="z-input"
                  />
                </div>
                <div>
                  <label className="z-label">Check Out</label>
                  <input
                    type="datetime-local"
                    value={checkOutTime}
                    onChange={(e) => setCheckOutTime(e.target.value)}
                    className="z-input"
                  />
                </div>
              </div>

              <div>
                <label className="z-label">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="z-select"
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
                <label className="z-label">Notes</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  className="z-textarea"
                  placeholder="Optional reason for manual regularization..."
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2 border-t border-[#ECECE8] pt-4">
              <button
                type="button"
                onClick={() => setShowManualModal(false)}
                className="z-btn z-btn-secondary z-btn-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={addManualAttendance}
                disabled={!selectedEmployee || !selectedDate}
                className="z-btn z-btn-primary z-btn-sm"
              >
                Add Entry
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Attendance;
