import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { format, subDays } from "date-fns";
import API from "../services/api";

const ACTION_WINDOW_SECONDS = 60;

const getIsAdmin = () => {
  const role = (localStorage.getItem("userRole") || "").toUpperCase();
  return role === "ADMIN" || role === "HR";
};

const recentDates = Array.from({ length: 7 }, (_, index) =>
  format(subDays(new Date(), index), "yyyy-MM-dd")
);

const statusLabel = (status) => (status || "not marked").replace(/_/g, " ");

const EMPTY_TIMER = {
  status: "not_started",
  hasStartedToday: false,
  remainingSeconds: 0,
  durationSeconds: ACTION_WINDOW_SECONDS,
  serverNow: null,
  startedAt: null,
  expiresAt: null,
};

const getRemainingFromTimer = (timer, serverOffsetRef) => {
  if (!timer?.expiresAt || timer.status !== "running") return 0;
  const serverNow = Date.now() - serverOffsetRef.current;
  return Math.max(
    0,
    Math.ceil((new Date(timer.expiresAt).getTime() - serverNow) / 1000)
  );
};

const useAttendanceTimer = () => {
  const [timer, setTimer] = useState(EMPTY_TIMER);
  const [timerLoading, setTimerLoading] = useState(true);
  const [timerError, setTimerError] = useState("");
  const serverOffsetRef = useRef(0);

  const applyTimer = useCallback((data) => {
    if (data?.serverNow) {
      serverOffsetRef.current = Date.now() - new Date(data.serverNow).getTime();
    }

    const nextTimer = { ...EMPTY_TIMER, ...data };
    const remainingSeconds = getRemainingFromTimer(nextTimer, serverOffsetRef);
    setTimer({
      ...nextTimer,
      status:
        nextTimer.status === "running" && remainingSeconds <= 0
          ? "expired"
          : nextTimer.status,
      remainingSeconds,
    });
  }, []);

  const fetchTimer = useCallback(async () => {
    try {
      setTimerLoading(true);
      setTimerError("");
      const response = await API.get("/attendance/timer/status");
      applyTimer(response.data);
      return response.data;
    } catch (err) {
      setTimerError(
        err.response?.data?.message || "Unable to load check-in status."
      );
      return null;
    } finally {
      setTimerLoading(false);
    }
  }, [applyTimer]);

  const startTimer = useCallback(async () => {
    try {
      setTimerLoading(true);
      setTimerError("");
      const response = await API.post("/attendance/timer/start");
      applyTimer(response.data);
      return { ok: true, data: response.data };
    } catch (err) {
      const existingTimer = err.response?.data?.timer;
      if (existingTimer) applyTimer(existingTimer);
      const message =
        err.response?.data?.message || "Unable to open daily check-in.";
      setTimerError(message);
      return { ok: false, message };
    } finally {
      setTimerLoading(false);
    }
  }, [applyTimer]);

  useEffect(() => {
    fetchTimer();
  }, [fetchTimer]);

  useEffect(() => {
    if (timer.status !== "running") return undefined;

    const intervalId = window.setInterval(() => {
      setTimer((current) => {
        const remainingSeconds = getRemainingFromTimer(current, serverOffsetRef);
        if (remainingSeconds <= 0) {
          return { ...current, status: "expired", remainingSeconds: 0 };
        }
        return { ...current, remainingSeconds };
      });
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [timer.status]);

  return { timer, timerLoading, timerError, fetchTimer, startTimer, setTimerError };
};

const Notice = ({ type, message, onClose }) => {
  const palette = {
    success: "bg-[#ECFDF5] border-[#A7F3D0] text-[#047857]",
    error: "bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]",
    info: "bg-[#EFF6FF] border-[#BFDBFE] text-[#1D4ED8]",
  }[type || "info"];

  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className={`flex items-center justify-between gap-3 px-4 py-3 rounded-lg border text-sm font-medium ${palette}`}
    >
      <span>{message}</span>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss message"
          className="px-2 py-0.5 font-semibold"
        >
          ×
        </button>
      )}
    </div>
  );
};

const TimerStatusPanel = ({ isAdmin = false }) => {
  const { timer, timerLoading, timerError, startTimer, setTimerError } =
    useAttendanceTimer();
  const [notice, setNotice] = useState("");
  const canStart = isAdmin && !timer.hasStartedToday && !timerLoading;

  const statusText =
    {
      not_started: "Not opened yet",
      running: "Check-in open",
      expired: "Closed for today",
    }[timer.status] || "Unavailable";

  const helperText =
    {
      not_started: isAdmin
        ? "Open today's check-in session when your team is ready."
        : "Your HR administrator has not opened today's check-in session yet.",
      running: "The daily check-in session is currently open.",
      expired: "Today's check-in session has concluded.",
    }[timer.status] || "Unable to read today's check-in status.";

  const timerProgress = Math.min(
    100,
    Math.max(
      0,
      ((timer.remainingSeconds || 0) / (timer.durationSeconds || ACTION_WINDOW_SECONDS)) *
        100
    )
  );

  const handleStart = async () => {
    const result = await startTimer();
    setNotice(
      result.ok ? "Daily check-in opened for your team." : result.message
    );
  };

  return (
    <section className="z-panel p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#475569]">Daily Session</p>
          <h2 className="text-lg font-semibold text-[#0F172A] mt-0.5 tabular-nums">
            {timer.status === "running"
              ? `Open (${timer.remainingSeconds}s remaining)`
              : statusText}
          </h2>
          <p className="text-sm text-[#475569] mt-1">{helperText}</p>
          {timer.startedAt && (
            <p className="text-xs text-[#475569] mt-2 tabular-nums">
              Opened {format(new Date(timer.startedAt), "hh:mm a")} · Closed{" "}
              {format(new Date(timer.expiresAt), "hh:mm a")}
            </p>
          )}
        </div>

        <span
          className={
            timer.status === "running"
              ? "z-badge z-badge-success self-start"
              : timer.status === "expired"
                ? "z-badge z-badge-neutral self-start"
                : "z-badge z-badge-warn self-start"
          }
        >
          {statusText}
        </span>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
        <div
          style={{ width: `${timer.status === "running" ? timerProgress : 0}%` }}
          className={`h-full transition-all duration-300 ${
            timer.remainingSeconds <= 10 ? "bg-[#B91C1C]" : "bg-[#1D4ED8]"
          }`}
        />
      </div>

      {timerError && (
        <Notice type="error" message={timerError} onClose={() => setTimerError("")} />
      )}
      {notice && (
        <Notice
          type={timer.status === "running" ? "success" : "info"}
          message={notice}
          onClose={() => setNotice("")}
        />
      )}

      {isAdmin && (
        <div>
          <button
            type="button"
            className="z-btn z-btn-primary"
            onClick={handleStart}
            disabled={!canStart}
          >
            {timerLoading
              ? "Checking session..."
              : timer.hasStartedToday
                ? "Session already opened today"
                : "Open Daily Check-In"}
          </button>
        </div>
      )}
    </section>
  );
};

const EmployeeList = ({ title, tone, employees }) => (
  <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4">
    <h3
      className={`text-sm font-semibold mb-3 ${
        tone === "present" ? "text-[#047857]" : "text-[#B91C1C]"
      }`}
    >
      {title} ({employees.length})
    </h3>
    {employees.length === 0 ? (
      <p className="text-xs text-[#475569]">No employees in this group.</p>
    ) : (
      <div className="divide-y divide-[#E2E8F0]">
        {employees.map((entry, index) => (
          <div
            className="py-2.5 flex items-center justify-between gap-3"
            key={entry.employee?._id || index}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold flex-shrink-0 ${
                  tone === "present"
                    ? "bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]"
                    : "bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]"
                }`}
              >
                {entry.employee?.name?.[0]?.toUpperCase() || "?"}
              </span>
              <span className="text-sm font-medium text-[#0F172A] truncate">
                {entry.employee?.name || "Unknown"}
              </span>
            </div>
            <span className="text-xs text-[#475569] tabular-nums flex-shrink-0">
              {entry.checkInTime
                ? `In ${format(new Date(entry.checkInTime), "HH:mm")}`
                : "Not marked"}
            </span>
          </div>
        ))}
      </div>
    )}
  </div>
);

const AdminDatePanel = () => {
  const [dateRecords, setDateRecords] = useState({});
  const [expandedDate, setExpandedDate] = useState(recentDates[0]);
  const [loadingDate, setLoadingDate] = useState("");
  const [error, setError] = useState("");

  const loadDate = useCallback(
    async (date) => {
      if (expandedDate === date && dateRecords[date]) {
        setExpandedDate("");
        return;
      }

      setExpandedDate(date);
      if (dateRecords[date]) return;

      try {
        setLoadingDate(date);
        setError("");
        const response = await API.get(`/attendance/date/${date}`);
        setDateRecords((prev) => ({ ...prev, [date]: response.data }));
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Unable to load attendance for this date."
        );
      } finally {
        setLoadingDate("");
      }
    },
    [dateRecords, expandedDate]
  );

  useEffect(() => {
    loadDate(recentDates[0]);
  }, []);

  return (
    <div className="space-y-6">
      <TimerStatusPanel isAdmin />

      <section className="z-panel overflow-hidden">
        <div className="px-6 py-4 bg-[#F1F5F9] border-b border-[#E2E8F0] flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">
              Daily Register
            </h2>
            <p className="text-xs text-[#475569] mt-0.5">Last 7 days</p>
          </div>
        </div>

        <div className="p-6 space-y-3">
          {error && (
            <Notice type="error" message={error} onClose={() => setError("")} />
          )}

          {recentDates.map((date) => {
            const record = dateRecords[date];
            const open = expandedDate === date;
            const isToday = date === format(new Date(), "yyyy-MM-dd");

            return (
              <div
                key={date}
                className="border border-[#E2E8F0] rounded-lg overflow-hidden bg-white"
              >
                <button
                  type="button"
                  onClick={() => loadDate(date)}
                  aria-expanded={open}
                  className={`w-full px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 text-left min-h-[48px] transition-colors ${
                    open ? "bg-[#EFF6FF]" : "hover:bg-[#F8FAFC]"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-[#0F172A]">
                      {format(new Date(`${date}T00:00:00`), "EEEE, MMM d")}
                    </span>
                    {isToday && (
                      <span className="z-badge z-badge-info">Today</span>
                    )}
                  </div>

                  {record && (
                    <div className="flex items-center gap-3 text-xs font-medium tabular-nums">
                      <span className="text-[#047857]">
                        {record.present?.length || 0} present
                      </span>
                      <span className="text-[#B91C1C]">
                        {record.absent?.length || 0} absent
                      </span>
                    </div>
                  )}
                </button>

                {open && (
                  <div className="p-4 border-t border-[#E2E8F0]">
                    {loadingDate === date && !record ? (
                      <p className="text-sm text-[#475569] text-center py-4">
                        Loading records...
                      </p>
                    ) : record ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <EmployeeList
                          title="Present"
                          tone="present"
                          employees={record.present || []}
                        />
                        <EmployeeList
                          title="Absent"
                          tone="absent"
                          employees={record.absent || []}
                        />
                      </div>
                    ) : null}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

const EmployeeAttendancePanel = () => {
  const [todayStatus, setTodayStatus] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [locating, setLocating] = useState(false);
  const [marking, setMarking] = useState(false);
  const [message, setMessage] = useState(null);
  const { timer, timerLoading, timerError, fetchTimer, setTimerError } =
    useAttendanceTimer();

  const isPresent = Boolean(todayStatus?.checkIn);
  const timerProgress = Math.min(
    100,
    Math.max(
      0,
      ((timer.remainingSeconds || 0) / (timer.durationSeconds || ACTION_WINDOW_SECONDS)) *
        100
    )
  );

  const fetchAttendance = useCallback(async () => {
    try {
      setLoading(true);
      const [todayResponse, historyResponse] = await Promise.all([
        API.get("/attendance/today"),
        API.get("/attendance/my-attendance?limit=20"),
      ]);
      setTodayStatus(todayResponse.data);
      setHistory(historyResponse.data.attendance || []);
    } catch (err) {
      setMessage({
        type: "error",
        text: err.response?.data?.message || "Unable to load attendance.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  const markPresent = async () => {
    if (timer.status !== "running" || isPresent) return;

    if (!navigator.geolocation) {
      setMessage({
        type: "error",
        text: "Location access is not available on this device.",
      });
      return;
    }

    setLocating(true);
    setMessage({ type: "info", text: "Confirming location for check-in..." });

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setLocating(false);
        setMarking(true);

        try {
          await API.post("/attendance/check-in", { latitude, longitude });
          setMessage({ type: "success", text: "Attendance marked for today." });
          await Promise.all([fetchAttendance(), fetchTimer()]);
        } catch (err) {
          setMessage({
            type: "error",
            text: err.response?.data?.message || "Unable to mark attendance.",
          });
        } finally {
          setMarking(false);
        }
      },
      () => {
        setLocating(false);
        setMessage({
          type: "error",
          text: "Location permission is required to complete check-in.",
        });
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const actionDisabled =
    loading ||
    timerLoading ||
    locating ||
    marking ||
    isPresent ||
    timer.status !== "running";

  return (
    <div className="space-y-6">
      {/* Today's Check-in Card */}
      <section className="z-panel p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#475569]">Today&apos;s Attendance</p>
          <h2 className="text-lg font-semibold text-[#0F172A] mt-0.5">
            {isPresent ? "Checked in for today" : "Ready to check in"}
          </h2>
          <p className="text-sm text-[#475569] mt-1">
            {isPresent && todayStatus?.checkIn?.time
              ? `Recorded at ${format(new Date(todayStatus.checkIn.time), "hh:mm a")}`
              : "Mark your daily attendance when today's check-in session is open."}
          </p>
        </div>

        <span
          className={
            isPresent
              ? "z-badge z-badge-success self-start"
              : "z-badge z-badge-warn self-start"
          }
        >
          {isPresent ? "Present" : "Not marked"}
        </span>
      </section>

      {/* Active Session + Check-in Button */}
      <section className="z-panel p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#475569]">Check-In Window</p>
            <h3 className="text-base font-semibold text-[#0F172A] mt-0.5 tabular-nums">
              {timer.status === "running"
                ? `Open (${timer.remainingSeconds}s remaining)`
                : timer.status === "expired"
                  ? "Closed for today"
                  : "Waiting for HR to open check-in"}
            </h3>
          </div>

          <button
            type="button"
            className="z-btn z-btn-primary min-h-[44px]"
            onClick={markPresent}
            disabled={actionDisabled}
          >
            {loading
              ? "Loading..."
              : timerLoading
                ? "Checking status..."
                : locating
                  ? "Checking location..."
                  : marking
                    ? "Recording..."
                    : isPresent
                      ? "Attendance marked"
                      : timer.status === "not_started"
                        ? "Waiting for HR"
                        : timer.status === "expired"
                          ? "Check-in closed"
                          : "Mark Attendance"}
          </button>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
          <div
            style={{ width: `${timer.status === "running" ? timerProgress : 0}%` }}
            className={`h-full transition-all duration-300 ${
              timer.remainingSeconds <= 10 ? "bg-[#B91C1C]" : "bg-[#1D4ED8]"
            }`}
          />
        </div>

        {timerError && (
          <Notice
            type="error"
            message={timerError}
            onClose={() => setTimerError("")}
          />
        )}
        {message && (
          <Notice
            type={message.type}
            message={message.text}
            onClose={() => setMessage(null)}
          />
        )}
      </section>

      {/* Recent Attendance */}
      <section className="z-panel overflow-hidden">
        <div className="px-6 py-4 bg-[#F1F5F9] border-b border-[#E2E8F0]">
          <h2 className="text-base font-semibold text-[#0F172A]">
            Recent Attendance History
          </h2>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <p className="text-sm text-[#475569] text-center py-8">
              Loading attendance...
            </p>
          ) : history.length === 0 ? (
            <p className="text-sm text-[#475569] text-center py-8">
              No attendance records found.
            </p>
          ) : (
            <table className="z-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Check In</th>
                  <th>Status</th>
                  <th>Coordinates</th>
                </tr>
              </thead>
              <tbody>
                {history.map((record) => (
                  <tr key={record._id}>
                    <td className="font-medium text-[#0F172A] tabular-nums">
                      {record.date ? format(new Date(record.date), "MMM d, yyyy") : "—"}
                    </td>
                    <td className="tabular-nums">
                      {record.checkIn?.time
                        ? format(new Date(record.checkIn.time), "HH:mm")
                        : "—"}
                    </td>
                    <td>
                      <span
                        className={`z-badge capitalize ${
                          record.status === "present"
                            ? "z-badge-success"
                            : record.status === "absent"
                              ? "z-badge-error"
                              : record.status === "late"
                                ? "z-badge-warn"
                                : "z-badge-info"
                        }`}
                      >
                        {statusLabel(record.status)}
                      </span>
                    </td>
                    <td className="text-xs text-[#475569] tabular-nums">
                      {record.checkIn?.location?.latitude
                        ? `${record.checkIn.location.latitude.toFixed(4)}, ${record.checkIn.location.longitude.toFixed(4)}`
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
};

export default function LocationAttendancePage() {
  const isAdmin = useMemo(() => getIsAdmin(), []);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A]">Daily Check-In</h1>
          <p className="text-sm text-[#475569] mt-1">
            {isAdmin
              ? "Open daily check-in and review team attendance by date."
              : "Mark your daily attendance and view recent check-ins."}
          </p>
        </div>
        <span className="z-badge z-badge-info self-start sm:self-auto">
          {format(new Date(), "EEE, MMM d")}
        </span>
      </div>

      {isAdmin ? <AdminDatePanel /> : <EmployeeAttendancePanel />}
    </div>
  );
}
