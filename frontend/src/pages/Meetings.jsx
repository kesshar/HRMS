import React, { useState, useEffect, useRef, useCallback } from "react";
import API from "../services/api";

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
  return new Date(iso).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

const DURATION_OPTIONS = [
  { label: "15 min", value: 15 },
  { label: "30 min", value: 30 },
  { label: "45 min", value: 45 },
  { label: "1 hour", value: 60 },
  { label: "90 min", value: 90 },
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
      .then((r) => setEmployees(r.data || []))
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
    if (!window.confirm("End the current meeting for everyone?")) return;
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
    secs > 0 && meeting
      ? Math.min(100, (secs / (meeting.jitsiDuration * 60)) * 100)
      : 0;

  return (
    <section className="z-panel overflow-hidden">
      <div className="px-6 py-4 bg-[#F1F5F9] border-b border-[#E2E8F0]">
        <h2 className="text-base font-semibold text-[#0F172A]">
          Meeting Session
        </h2>
        <p className="text-xs text-[#475569] mt-0.5">
          Start a team video meeting with a chosen duration and participant access.
        </p>
      </div>

      <div className="p-6">
        {!meeting ? (
          <div className="space-y-6">
            <div>
              <span className="z-label">Duration</span>
              <div className="grid grid-cols-3 gap-2.5">
                {DURATION_OPTIONS.map((opt) => {
                  const active = duration === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setDuration(opt.value)}
                      className={`px-3 py-2.5 rounded-lg text-sm font-medium border min-h-[42px] transition-colors ${
                        active
                          ? "bg-[#EFF6FF] border-[#1D4ED8] text-[#1D4ED8]"
                          : "bg-white border-[#CBD5E1] text-[#1E293B] hover:bg-[#F8FAFC]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="z-label">Participants</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    v: "all",
                    label: "All Employees",
                    sub: "Anyone in your organization can join",
                  },
                  {
                    v: "selected",
                    label: "Selected Team Members",
                    sub: "Restrict access to specific invitees",
                  },
                ].map((opt) => {
                  const active = accessType === opt.v;
                  return (
                    <button
                      key={opt.v}
                      type="button"
                      onClick={() => setAccessType(opt.v)}
                      className={`p-3.5 rounded-lg border text-left transition-colors ${
                        active
                          ? "bg-[#EFF6FF] border-[#1D4ED8]"
                          : "bg-white border-[#CBD5E1] hover:bg-[#F8FAFC]"
                      }`}
                    >
                      <span
                        className={`block text-sm font-semibold ${
                          active ? "text-[#1D4ED8]" : "text-[#0F172A]"
                        }`}
                      >
                        {opt.label}
                      </span>
                      <span className="block text-xs text-[#475569] mt-0.5">
                        {opt.sub}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {accessType === "selected" && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#475569]">
                    Invitees ({selectedEmps.length} selected)
                  </span>
                  {selectedEmps.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedEmps([])}
                      className="text-xs font-medium text-[#B91C1C]"
                    >
                      Clear selection
                    </button>
                  )}
                </div>
                <div className="max-h-52 overflow-y-auto border border-[#CBD5E1] rounded-lg divide-y divide-[#E2E8F0]">
                  {employees.map((emp) => {
                    const sel = selectedEmps.includes(emp._id);
                    return (
                      <label
                        key={emp._id}
                        className={`flex items-center justify-between gap-3 px-3.5 py-2.5 cursor-pointer text-sm ${
                          sel ? "bg-[#EFF6FF]" : "bg-white hover:bg-[#F8FAFC]"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={sel}
                            onChange={() => toggleEmp(emp._id)}
                            className="w-4 h-4 accent-[#1D4ED8]"
                          />
                          <div>
                            <p className="font-medium text-[#0F172A]">{emp.name}</p>
                            <p className="text-xs text-[#475569]">
                              {emp.department || emp.email}
                            </p>
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              id="start-meeting-btn"
              type="button"
              onClick={handleStart}
              disabled={
                loading || (accessType === "selected" && selectedEmps.length === 0)
              }
              className="z-btn z-btn-primary w-full min-h-[44px]"
            >
              {loading ? "Creating meeting..." : "Start Meeting"}
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="z-badge z-badge-success">Live</span>
                <span className="text-xs text-[#475569] tabular-nums">
                  Ends at {fmtTime(meeting.jitsiExpiresAt)}
                </span>
              </div>
              <span className="text-sm font-semibold text-[#047857] tabular-nums">
                {fmtCountdown(secs)} remaining
              </span>
            </div>

            <div className="w-full h-2 bg-[#F1F5F9] rounded-full overflow-hidden">
              <div
                style={{ width: `${pct}%` }}
                className="h-full bg-[#047857] rounded-full transition-all"
              />
            </div>

            <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg space-y-3">
              <p className="text-xs font-medium text-[#475569]">Meeting Link</p>
              <p className="text-sm font-medium text-[#1D4ED8] break-all">
                {meeting.jitsiLink}
              </p>
              <div className="flex flex-wrap gap-2.5">
                <button
                  id="copy-link-btn"
                  type="button"
                  onClick={handleCopy}
                  className="z-btn z-btn-secondary"
                >
                  {copied ? "Copied" : "Copy Link"}
                </button>
                <button
                  id="open-meeting-btn"
                  type="button"
                  onClick={() => window.open(meeting.jitsiLink, "_blank")}
                  className="z-btn z-btn-primary"
                >
                  Open Meeting
                </button>
              </div>
            </div>

            {meeting.jitsiAccessType === "selected" &&
              meeting.jitsiSelectedEmployees?.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-[#475569] mb-2">
                    Invited ({meeting.jitsiSelectedEmployees.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {meeting.jitsiSelectedEmployees.map((emp) => (
                      <span key={emp._id} className="z-badge z-badge-info">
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
              {ending ? "Ending..." : "End Meeting for Everyone"}
            </button>
          </div>
        )}
      </div>
    </section>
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
    } catch (err) {
      const code = err.response?.data?.code;
      const status = err.response?.status;
      if (code === "NOT_INVITED" || status === 404) {
        setMeeting(null);
        setSecs(0);
        clearInterval(tickRef.current);
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    const poll = async () => {
      if (active) {
        await fetchActive();
      }
    };
    poll();
    pollRef.current = setInterval(fetchActive, 15000);
    return () => {
      active = false;
      clearInterval(pollRef.current);
      clearInterval(tickRef.current);
    };
  }, [fetchActive]);

  return (
    <section className="z-panel overflow-hidden">
      <div className="px-6 py-4 bg-[#F1F5F9] border-b border-[#E2E8F0] flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-[#0F172A]">
            Team Meeting
          </h2>
          <p className="text-xs text-[#475569] mt-0.5">
            {meeting ? "A meeting is active now." : "No active meeting right now."}
          </p>
        </div>
        {meeting && <span className="z-badge z-badge-success">Live</span>}
      </div>

      <div className="p-8 text-center">
        {meeting ? (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-[#0F172A]">
              Your meeting is ready
            </h3>
            <p className="text-sm text-[#047857] font-medium tabular-nums">
              {fmtCountdown(secs)} remaining
            </p>
            <button
              id="join-meeting-btn"
              type="button"
              onClick={() => window.open(meeting.jitsiLink, "_blank", "noopener")}
              className="z-btn z-btn-emerald min-h-[44px] px-6"
            >
              Join Meeting
            </button>
          </div>
        ) : (
          <div className="py-4">
            <h3 className="text-base font-semibold text-[#0F172A]">
              No active meeting
            </h3>
            <p className="text-sm text-[#475569] mt-1">
              When an administrator starts a meeting for you, a join button will appear here.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

export default function Meetings() {
  const role = (localStorage.getItem("userRole") || "").toLowerCase();
  const isAdmin = role === "admin" || role === "hr";

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="pb-5 border-b border-[#E2E8F0]">
        <h1 className="text-2xl font-semibold text-[#0F172A]">Meetings</h1>
        <p className="text-sm text-[#475569] mt-1">
          {isAdmin
            ? "Start and share live team video sessions."
            : "Join live team video meetings when available."}
        </p>
      </div>

      {isAdmin ? <AdminPanel /> : <EmployeePanel />}
    </div>
  );
}
