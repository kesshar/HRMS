import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { format, subDays } from "date-fns";
import API from "../services/api";
import PageHeader from "../components/PageHeader";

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
  return Math.max(0, Math.ceil((new Date(timer.expiresAt).getTime() - serverNow) / 1000));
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
      status: nextTimer.status === "running" && remainingSeconds <= 0 ? "expired" : nextTimer.status,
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
      setTimerError(err.response?.data?.message || "Unable to load attendance timer.");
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
      const message = err.response?.data?.message || "Unable to start attendance timer.";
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

    const intervalId = setInterval(() => {
      const remainingSeconds = getRemainingFromTimer(timer, serverOffsetRef);
      setTimer((prev) => ({
        ...prev,
        status: remainingSeconds <= 0 ? "expired" : prev.status,
        remainingSeconds,
      }));
    }, 500);

    return () => clearInterval(intervalId);
  }, [timer.expiresAt, timer.status]);

  return { timer, timerLoading, timerError, fetchTimer, startTimer, setTimerError };
};

const Notice = ({ type = "info", message, onClose }) => {
  const styles =
    type === "error"
      ? "border-[#F8C4C4] bg-[#FEF2F2] text-[#991B1B]"
      : type === "success"
      ? "border-[#B4DFCA] bg-[#ECF7F1] text-[#0F5E3C]"
      : "border-[#BFDBEE] bg-[#EFF6FB] text-[#1E4E79]";

  return (
    <div
      role="status"
      className={`flex items-center justify-between gap-3 rounded-md border px-3.5 py-2.5 text-sm ${styles}`}
    >
      <span>{message}</span>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss message"
          className="text-xs font-semibold hover:underline"
        >
          Dismiss
        </button>
      )}
    </div>
  );
};

const TimerStatusPanel = ({ isAdmin = false }) => {
  const { timer, timerLoading, timerError, startTimer, setTimerError } = useAttendanceTimer();
  const [notice, setNotice] = useState("");
  const timerProgress = Math.min(
    100,
    Math.max(0, ((timer.remainingSeconds || 0) / (timer.durationSeconds || ACTION_WINDOW_SECONDS)) * 100)
  );
  const canStart = isAdmin && !timer.hasStartedToday && !timerLoading;

  const statusText =
    {
      not_started: "Not started",
      running: "Window open",
      expired: "Window closed",
    }[timer.status] || "Unavailable";

  const helperText =
    {
      not_started: isAdmin
        ? "Start today's 60-second attendance check-in window when your team is ready."
        : "Waiting for HR to open today's attendance window.",
      running: "Employees can submit coordinate check-ins until the countdown reaches zero.",
      expired: "Today's attendance window has closed.",
    }[timer.status] || "Unable to read the current timer state.";

  const handleStart = async () => {
    const result = await startTimer();
    setNotice(result.ok ? "Attendance timer started for today." : result.message);
  };

  return (
    <section className="z-panel space-y-4 p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
            Synchronized Attendance Window
          </p>
          <h2 className="font-heading mt-1 text-xl font-semibold tabular-nums text-[#14191F]">
            {timer.status === "running" ? `${timer.remainingSeconds}s remaining` : statusText}
          </h2>
          <p className="mt-1 text-sm text-[#4A5562]">{helperText}</p>
          {timer.startedAt && (
            <p className="mt-1.5 font-mono text-xs text-[#5D6775]">
              Started {format(new Date(timer.startedAt), "hh:mm a")} · Expires{" "}
              {format(new Date(timer.expiresAt), "hh:mm a")}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-4">
          <div className="text-right">
            <span
              className={`z-badge ${
                timer.status === "running"
                  ? "z-badge-success"
                  : timer.status === "expired"
                  ? "z-badge-danger"
                  : "z-badge-warning"
              }`}
            >
              {statusText}
            </span>
            <p className="mt-1.5 font-mono text-lg font-semibold tabular-nums text-[#14191F]">
              {timer.status === "running" ? `${timer.remainingSeconds}s` : "0s"}
            </p>
          </div>
        </div>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-[#ECECE8]">
        <div
          style={{ width: `${timer.status === "running" ? timerProgress : 0}%` }}
          className={`h-full transition-all duration-300 ${
            timer.remainingSeconds <= 10 ? "bg-[#B91C1C]" : "bg-[#0F4C45]"
          }`}
        />
      </div>

      {timerError && <Notice type="error" message={timerError} onClose={() => setTimerError("")} />}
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
              ? "Checking timer..."
              : timer.hasStartedToday
              ? "Timer Already Started Today"
              : "Start 60-Second Attendance Window"}
          </button>
        </div>
      )}
    </section>
  );
};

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
        setError(err.response?.data?.message || "Unable to load attendance for this date.");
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
        <div className="flex items-center justify-between border-b border-[#E2E3DE] px-6 py-4">
          <div>
            <h2 className="font-heading text-base font-semibold text-[#14191F]">
              Daily Register
            </h2>
            <p className="text-xs text-[#5D6775]">Presence breakdown for the past 7 days</p>
          </div>
          <span className="z-badge">Last 7 days</span>
        </div>

        {error && (
          <div className="p-4">
            <Notice type="error" message={error} onClose={() => setError("")} />
          </div>
        )}

        <div className="divide-y divide-[#ECECE8]">
          {recentDates.map((date) => {
            const record = dateRecords[date];
            const open = expandedDate === date;
            const isToday = date === format(new Date(), "yyyy-MM-dd");

            return (
              <div key={date}>
                <button
                  type="button"
                  onClick={() => loadDate(date)}
                  className={`flex w-full items-center justify-between gap-4 px-6 py-4 text-left transition-colors ${
                    open ? "bg-[#F7F7F5]" : "hover:bg-[#F7F7F5]"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-sm font-medium text-[#14191F]">
                      {format(new Date(`${date}T00:00:00`), "EEEE, MMM d")}
                    </span>
                    {isToday && <span className="z-badge z-badge-brand">Today</span>}
                  </div>

                  {record && (
                    <div className="flex items-center gap-3 font-mono text-xs">
                      <span className="text-[#0F5E3C]">{record.present?.length || 0} present</span>
                      <span className="text-[#991B1B]">{record.absent?.length || 0} absent</span>
                    </div>
                  )}
                </button>

                {open && (
                  <div className="border-t border-[#ECECE8] bg-[#F7F7F5] px-6 py-4">
                    {loadingDate === date && !record ? (
                      <p className="text-center text-sm text-[#5D6775]">Loading records...</p>
                    ) : record ? (
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <EmployeeList title="Present" tone="present" employees={record.present || []} />
                        <EmployeeList title="Absent" tone="absent" employees={record.absent || []} />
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

const EmployeeList = ({ title, tone, employees }) => (
  <div className="rounded-md border border-[#E2E3DE] bg-white p-4">
    <h3
      className={`text-xs font-semibold uppercase tracking-wider ${
        tone === "present" ? "text-[#0F5E3C]" : "text-[#991B1B]"
      }`}
    >
      {title} ({employees.length})
    </h3>

    {employees.length === 0 ? (
      <p className="mt-3 text-sm text-[#5D6775]">No employees in this list.</p>
    ) : (
      <ul className="mt-3 divide-y divide-[#ECECE8]">
        {employees.map((entry, index) => (
          <li
            key={entry.employee?._id || index}
            className="flex items-center justify-between py-2 text-sm"
          >
            <span className="font-medium text-[#14191F]">
              {entry.employee?.name || "Unknown"}
            </span>
            <span className="font-mono text-xs text-[#5D6775]">
              {entry.checkInTime ? `In ${format(new Date(entry.checkInTime), "HH:mm")}` : "Not marked"}
            </span>
          </li>
        ))}
      </ul>
    )}
  </div>
);

const EmployeeAttendancePanel = () => {
  const [todayStatus, setTodayStatus] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [locating, setLocating] = useState(false);
  const [marking, setMarking] = useState(false);
  const [message, setMessage] = useState(null);
  const { timer, timerLoading, timerError, fetchTimer, setTimerError } = useAttendanceTimer();

  const isPresent = Boolean(todayStatus?.checkIn);
  const timerProgress = Math.min(
    100,
    Math.max(0, ((timer.remainingSeconds || 0) / (timer.durationSeconds || ACTION_WINDOW_SECONDS)) * 100)
  );
  const timerMessage =
    {
      not_started: "Waiting for HR to open today's attendance window.",
      running: "Submit your location check-in before the countdown ends.",
      expired: "Today's attendance window has closed.",
    }[timer.status] || "Checking timer status.";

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
      setMessage({ type: "error", text: err.response?.data?.message || "Unable to load attendance." });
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
      setMessage({ type: "error", text: "Location services are not available on this device." });
      return;
    }

    setLocating(true);
    setMessage({ type: "info", text: "Reading your current coordinates..." });

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setLocating(false);
        setMarking(true);

        try {
          await API.post("/attendance/check-in", { latitude, longitude });
          setMessage({ type: "success", text: "Attendance marked successfully." });
          await Promise.all([fetchAttendance(), fetchTimer()]);
        } catch (err) {
          setMessage({ type: "error", text: err.response?.data?.message || "Unable to mark attendance." });
        } finally {
          setMarking(false);
        }
      },
      () => {
        setLocating(false);
        setMessage({ type: "error", text: "Location permission is required to mark attendance." });
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const actionDisabled =
    loading || timerLoading || locating || marking || isPresent || timer.status !== "running";

  return (
    <div className="space-y-6">
      <section className="z-panel flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
            Today&apos;s Status
          </p>
          <h2 className="font-heading mt-1 text-lg font-semibold text-[#14191F]">
            {isPresent ? "Attendance recorded" : "Coordinate check-in"}
          </h2>
          <p className="mt-1 text-sm text-[#4A5562]">
            {isPresent && todayStatus?.checkIn?.time
              ? `Checked in at ${format(new Date(todayStatus.checkIn.time), "hh:mm a")}`
              : "Check in using your device location while the HR window is open."}
          </p>
        </div>

        <span className={`z-badge ${isPresent ? "z-badge-success" : "z-badge-warning"}`}>
          {isPresent ? "Present" : "Pending"}
        </span>
      </section>

      <section className="z-panel space-y-4 p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
              Action Window
            </p>
            <h2 className="font-heading mt-1 text-xl font-semibold tabular-nums text-[#14191F]">
              {timer.status === "running"
                ? `${timer.remainingSeconds}s remaining`
                : timer.status.replace("_", " ")}
            </h2>
            <p className="mt-1 text-sm text-[#4A5562]">{timerMessage}</p>
          </div>
          <span className="font-mono text-lg font-semibold tabular-nums text-[#0F4C45]">
            {timer.status === "running" ? `${timer.remainingSeconds}s` : "0s"}
          </span>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-[#ECECE8]">
          <div
            style={{ width: `${timer.status === "running" ? timerProgress : 0}%` }}
            className={`h-full transition-all duration-300 ${
              timer.remainingSeconds <= 10 ? "bg-[#B91C1C]" : "bg-[#0F4C45]"
            }`}
          />
        </div>

        {timerError && <Notice type="error" message={timerError} onClose={() => setTimerError("")} />}
        {message && <Notice type={message.type} message={message.text} onClose={() => setMessage(null)} />}

        <div>
          <button
            type="button"
            className="z-btn z-btn-primary w-full sm:w-auto"
            onClick={markPresent}
            disabled={actionDisabled}
          >
            {loading
              ? "Loading..."
              : timerLoading
              ? "Checking timer..."
              : locating
              ? "Checking coordinates..."
              : marking
              ? "Recording attendance..."
              : isPresent
              ? "Attendance Marked"
              : timer.status === "not_started"
              ? "Waiting for HR Window"
              : timer.status === "expired"
              ? "Window Closed"
              : "Mark Attendance"}
          </button>
        </div>
      </section>

      <section className="z-panel overflow-hidden">
        <div className="border-b border-[#E2E3DE] px-6 py-4">
          <h2 className="font-heading text-base font-semibold text-[#14191F]">
            Recent Attendance
          </h2>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-[#5D6775]">Loading attendance...</div>
        ) : history.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#5D6775]">No attendance records found.</div>
        ) : (
          <div className="z-table-wrap">
            <table className="z-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Check-In</th>
                  <th>Status</th>
                  <th>Coordinates</th>
                </tr>
              </thead>
              <tbody>
                {history.map((record) => (
                  <tr key={record._id}>
                    <td className="font-medium text-[#14191F]">
                      {record.date ? format(new Date(record.date), "MMM d, yyyy") : "—"}
                    </td>
                    <td className="font-mono text-xs text-[#4A5562]">
                      {record.checkIn?.time ? format(new Date(record.checkIn.time), "HH:mm") : "—"}
                    </td>
                    <td>
                      <span
                        className={`z-badge capitalize ${
                          record.status === "present"
                            ? "z-badge-success"
                            : record.status === "absent"
                            ? "z-badge-danger"
                            : "z-badge-warning"
                        }`}
                      >
                        {statusLabel(record.status)}
                      </span>
                    </td>
                    <td className="font-mono text-xs text-[#5D6775]">
                      {record.checkIn?.location?.latitude
                        ? `${record.checkIn.location.latitude.toFixed(4)}, ${record.checkIn.location.longitude.toFixed(4)}`
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default function LocationAttendancePage() {
  const isAdmin = useMemo(() => getIsAdmin(), []);

  return (
    <div>
      <PageHeader
        eyebrow="Attendance"
        title={isAdmin ? "Attendance Window & Register" : "Mark Attendance"}
        description={
          isAdmin
            ? "Open the synchronized daily check-in window and inspect team attendance logs."
            : "Verify daily presence using your coordinates during the active window."
        }
        actions={
          <span className="z-badge font-mono">{format(new Date(), "EEE, MMM d")}</span>
        }
      />

      {isAdmin ? <AdminDatePanel /> : <EmployeeAttendancePanel />}
    </div>
  );
}
