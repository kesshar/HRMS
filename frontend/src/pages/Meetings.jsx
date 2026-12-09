import { useState, useEffect, useRef, useCallback } from "react";
import API from "../services/api";
import PageHeader from "../components/PageHeader";

function computeSecondsLeft(data) {
  if (!data) return 0;
  const expiryRef = data.jitsiExpiresAt || data.expiresAt;
  if (!expiryRef) return 0;
  return Math.max(0, Math.round((new Date(expiryRef) - Date.now()) / 1000));
}

function fmtCountdown(s) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m ${String(sec).padStart(2, "0")}s`;
}

function fmtTime(iso) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

const DURATION_OPTIONS = [
  { label: "15 minutes", value: 15 },
  { label: "30 minutes", value: 30 },
  { label: "45 minutes", value: 45 },
  { label: "1 hour", value: 60 },
  { label: "90 minutes", value: 90 },
  { label: "2 hours", value: 120 },
];

function AdminPanel() {
  const [meeting, setMeeting] = useState(null);
  const [secs, setSecs] = useState(0);
  const [loading, setLoading] = useState(false);
  const [ending, setEnding] = useState(false);
  const [copied, setCopied] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [duration, setDuration] = useState(60);
  const [accessType, setAccessType] = useState("all");
  const [selectedEmps, setSelectedEmps] = useState([]);

  const tickRef = useRef(null);
  const pollRef = useRef(null);

  useEffect(() => {
    API.get("/employees")
      .then((r) => setEmployees(Array.isArray(r.data) ? r.data : []))
      .catch(() => {});
  }, []);

  const startTick = useCallback((initial) => {
    clearInterval(tickRef.current);
    tickRef.current = setInterval(() => {
      setSecs((c) => {
        if (c <= 1) {
          clearInterval(tickRef.current);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    setSecs(initial);
  }, []);

  const fetchActive = useCallback(async () => {
    try {
      const r = await API.get("/meetings/jitsi/active");
      const data = r.data;
      setMeeting(data);
      const rem = computeSecondsLeft(data);
      startTick(rem <= 0 ? 0 : rem);
    } catch (err) {
      if (err?.response?.status === 404) {
        setMeeting(null);
        setSecs(0);
        clearInterval(tickRef.current);
      }
    }
  }, [startTick]);

  useEffect(() => {
    fetchActive();
    pollRef.current = setInterval(fetchActive, 30000);
    return () => {
      clearInterval(pollRef.current);
      clearInterval(tickRef.current);
    };
  }, [fetchActive]);

  const handleStart = async () => {
    setLoading(true);
    try {
      const r = await API.post("/meetings/jitsi/create", {
        duration,
        accessType,
        selectedEmployees: accessType === "selected" ? selectedEmps : [],
      });
      setMeeting(r.data);
      startTick(computeSecondsLeft(r.data));
    } catch (err) {
      alert("Failed: " + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleEnd = async () => {
    if (!window.confirm("End the meeting for everyone?")) return;
    setEnding(true);
    try {
      await API.post("/meetings/jitsi/end");
      setMeeting(null);
      setSecs(0);
      clearInterval(tickRef.current);
    } catch (err) {
      alert("Failed: " + (err.response?.data?.message || err.message));
    } finally {
      setEnding(false);
    }
  };

  const toggleEmp = (id) =>
    setSelectedEmps((prev) =>
      prev.includes(id) ? prev.filter((e) => e !== id) : [...prev, id]
    );

  const handleCopy = () => {
    navigator.clipboard.writeText(meeting.jitsiLink).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  };

  const pct =
    secs > 0 && meeting ? Math.min(100, (secs / (meeting.jitsiDuration * 60)) * 100) : 0;

  return (
    <div className="z-panel overflow-hidden">
      <div className="border-b border-[#E2E3DE] bg-[#F1F1EE] px-6 py-4">
        <h2 className="font-heading text-base font-semibold text-[#14191F]">
          Meeting Session Control
        </h2>
        <p className="mt-0.5 text-xs text-[#5D6775]">
          Start a timed video session and control participant access.
        </p>
      </div>

      <div className="p-6">
        {!meeting ? (
          <div className="space-y-6">
            <div>
              <label className="z-label">Meeting Duration</label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {DURATION_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setDuration(opt.value)}
                    className={`rounded-md border px-3 py-2 text-sm font-medium transition-colors ${
                      duration === opt.value
                        ? "border-[#0F4C45] bg-[#EAF3F1] text-[#0F4C45]"
                        : "border-[#E2E3DE] bg-white text-[#4A5562] hover:bg-[#F7F7F5]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="z-label">Participant Access</label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[
                  { v: "all", label: "All Employees", sub: "Everyone in your organization" },
                  { v: "selected", label: "Selected Only", sub: "Restrict to invited staff" },
                ].map((opt) => (
                  <button
                    key={opt.v}
                    type="button"
                    onClick={() => setAccessType(opt.v)}
                    className={`rounded-md border p-3.5 text-left transition-colors ${
                      accessType === opt.v
                        ? "border-[#0F4C45] bg-[#EAF3F1]"
                        : "border-[#E2E3DE] bg-white hover:bg-[#F7F7F5]"
                    }`}
                  >
                    <p className="text-sm font-semibold text-[#14191F]">{opt.label}</p>
                    <p className="mt-0.5 text-xs text-[#5D6775]">{opt.sub}</p>
                  </button>
                ))}
              </div>
            </div>

            {accessType === "selected" && (
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
                    Select Employees ({selectedEmps.length})
                  </p>
                  {selectedEmps.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedEmps([])}
                      className="text-xs font-medium text-[#991B1B] hover:underline"
                    >
                      Clear all
                    </button>
                  )}
                </div>
                <div className="max-h-52 divide-y divide-[#ECECE8] overflow-y-auto rounded-md border border-[#E2E3DE]">
                  {employees.map((emp) => {
                    const sel = selectedEmps.includes(emp._id);
                    return (
                      <label
                        key={emp._id}
                        className="flex cursor-pointer items-center gap-3 px-3.5 py-2.5 hover:bg-[#F7F7F5]"
                      >
                        <input
                          type="checkbox"
                          checked={sel}
                          onChange={() => toggleEmp(emp._id)}
                          className="h-4 w-4 accent-[#0F4C45]"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-[#14191F]">{emp.name}</p>
                          <p className="truncate text-xs text-[#5D6775]">
                            {emp.department || emp.email}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                  {employees.length === 0 && (
                    <p className="p-4 text-center text-xs text-[#5D6775]">No employees found</p>
                  )}
                </div>
              </div>
            )}

            <button
              id="start-meeting-btn"
              type="button"
              onClick={handleStart}
              disabled={loading || (accessType === "selected" && selectedEmps.length === 0)}
              className="z-btn z-btn-primary w-full"
            >
              {loading
                ? "Creating Session..."
                : `Start ${DURATION_OPTIONS.find((o) => o.value === duration)?.label} Meeting`}
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="z-badge z-badge-success">Live Session</span>
                <span className="text-xs text-[#5D6775]">
                  {meeting.jitsiDuration} min · ends {fmtTime(meeting.jitsiExpiresAt)}
                </span>
              </div>
              <span className="font-mono text-sm font-semibold tabular-nums text-[#0F4C45]">
                {fmtCountdown(secs)} remaining
              </span>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-[#ECECE8]">
              <div
                style={{ width: `${pct}%` }}
                className="h-full bg-[#0F4C45] transition-all duration-1000"
              />
            </div>

            <div className="rounded-md border border-[#E2E3DE] bg-[#F7F7F5] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
                Meeting Link
              </p>
              <p className="mt-1 break-all font-mono text-xs text-[#0F4C45]">
                {meeting.jitsiLink}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  id="copy-link-btn"
                  type="button"
                  onClick={handleCopy}
                  className="z-btn z-btn-secondary z-btn-sm"
                >
                  {copied ? "Copied" : "Copy Link"}
                </button>
                <button
                  id="open-meeting-btn"
                  type="button"
                  onClick={() => window.open(meeting.jitsiLink, "_blank")}
                  className="z-btn z-btn-primary z-btn-sm"
                >
                  Open Meeting
                </button>
              </div>
            </div>

            {meeting.jitsiAccessType === "selected" &&
              meeting.jitsiSelectedEmployees?.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#5D6775]">
                    Invited Employees ({meeting.jitsiSelectedEmployees.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {meeting.jitsiSelectedEmployees.map((emp) => (
                      <span key={emp._id} className="z-badge">
                        {emp.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

            <button
              id="end-meeting-btn"
              type="button"
              onClick={handleEnd}
              disabled={ending}
              className="z-btn z-btn-danger w-full"
            >
              {ending ? "Ending Meeting..." : "End Meeting for Everyone"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function EmployeePanel() {
  const [meeting, setMeeting] = useState(null);
  const [secs, setSecs] = useState(0);
  const tickRef = useRef(null);
  const pollRef = useRef(null);

  const fetchActive = useCallback(async () => {
    try {
      const r = await API.get("/meetings/jitsi/active");
      const data = r.data;
      const rem = computeSecondsLeft(data);
      if (rem <= 0) {
        setMeeting(null);
        setSecs(0);
        clearInterval(tickRef.current);
        return;
      }
      setMeeting(data);
      setSecs(rem);
      clearInterval(tickRef.current);
      tickRef.current = setInterval(() => {
        setSecs((c) => {
          if (c <= 1) {
            clearInterval(tickRef.current);
            return 0;
          }
          return c - 1;
        });
      }, 1000);
    } catch {
      setMeeting(null);
      setSecs(0);
      clearInterval(tickRef.current);
    }
  }, []);

  useEffect(() => {
    const initTimer = setTimeout(fetchActive, 0);
    pollRef.current = setInterval(fetchActive, 15000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(pollRef.current);
      clearInterval(tickRef.current);
    };
  }, [fetchActive]);

  return (
    <div className="z-panel overflow-hidden">
      <div className="flex items-center justify-between border-b border-[#E2E3DE] bg-[#F1F1EE] px-6 py-4">
        <div>
          <h2 className="font-heading text-base font-semibold text-[#14191F]">
            Active Meeting Session
          </h2>
          <p className="mt-0.5 text-xs text-[#5D6775]">
            {meeting ? "A team meeting is currently in progress." : "No ongoing meeting right now."}
          </p>
        </div>
        {meeting && <span className="z-badge z-badge-success">Live</span>}
      </div>

      <div className="p-6">
        {meeting ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#E2E3DE] bg-[#F7F7F5] p-4">
              <div>
                <p className="text-sm font-semibold text-[#14191F]">Session Ready</p>
                <p className="mt-0.5 text-xs text-[#5D6775]">
                  {meeting.jitsiAccessType === "all"
                    ? "Open to all employees"
                    : "Restricted invite"}
                </p>
              </div>
              <span className="font-mono text-sm font-semibold text-[#0F4C45]">
                {fmtCountdown(secs)} left
              </span>
            </div>

            <button
              id="join-meeting-btn"
              type="button"
              onClick={() => window.open(meeting.jitsiLink, "_blank", "noopener")}
              className="z-btn z-btn-primary w-full"
            >
              Join Meeting in New Tab
            </button>
          </div>
        ) : (
          <div className="py-8 text-center">
            <p className="text-sm font-medium text-[#14191F]">No Active Meeting</p>
            <p className="mt-1 text-xs text-[#5D6775]">
              This page refreshes automatically every 15 seconds.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Meetings() {
  const role = (localStorage.getItem("userRole") || "").toLowerCase();
  const isAdmin = role === "admin" || role === "hr";

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow="Communication"
        title={isAdmin ? "Video Meetings" : "Team Meetings"}
        description={
          isAdmin
            ? "Create timed Jitsi meeting rooms for all staff or selected participants."
            : "Join live team meetings opened by your administrator."
        }
      />

      {isAdmin ? <AdminPanel /> : <EmployeePanel />}
    </div>
  );
}
