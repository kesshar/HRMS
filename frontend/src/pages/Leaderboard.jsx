import { useState, useEffect } from "react";
import API from "../services/api";
import PageHeader from "../components/PageHeader";

const Leaderboard = () => {
  const [leaderboard, setLeaderboard] = useState([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const [loading, setLoading] = useState(true);

  const [showRatingModal, setShowRatingModal] = useState(false);
  const [selectedPerfId, setSelectedPerfId] = useState(null);
  const [ratingVal, setRatingVal] = useState(3);

  useEffect(() => {
    const userRole = localStorage.getItem("userRole")?.toLowerCase();
    setIsAdmin(userRole === "admin" || userRole === "hr");
    fetchLeaderboard();
  }, [month, year]);

  const fetchLeaderboard = async () => {
    try {
      setLoading(true);
      const res = await API.get(`/performance/leaderboard?month=${month}&year=${year}`);
      setLeaderboard(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
    } finally {
      setLoading(false);
    }
  };

  const calculateLeaderboard = async () => {
    try {
      if (
        !window.confirm(
          "Run performance calculator engine? This evaluates all tasks, attendance, and leaves for the specified month."
        )
      ) {
        return;
      }
      setLoading(true);
      await API.post("/performance/generate", { month, year });
      alert("Scores recalculated successfully.");
      fetchLeaderboard();
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || "Error calculating scores";
      alert(`Performance calculation failed: ${errorMsg}`);
    } finally {
      setLoading(false);
    }
  };

  const saveRating = async () => {
    try {
      await API.patch("/performance/rating", { perfId: selectedPerfId, rating: ratingVal });
      setShowRatingModal(false);
      fetchLeaderboard();
    } catch {
      alert("Error updating rating");
    }
  };

  const top3 = leaderboard.slice(0, 3);

  return (
    <div>
      <PageHeader
        eyebrow="Performance"
        title="Performance Leaderboard"
        description="Weighted monthly ranking across Attendance (40%), Tasks (30%), Leaves (15%), and HR Rating (15%)."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Select month"
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="z-select w-36 py-1.5 text-xs"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => (
                <option key={m} value={m}>
                  {new Date(2000, m - 1, 1).toLocaleString("default", { month: "long" })}
                </option>
              ))}
            </select>

            <input
              type="number"
              aria-label="Select year"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="z-input w-24 py-1.5 font-mono text-xs"
            />

            {isAdmin && (
              <button
                type="button"
                onClick={calculateLeaderboard}
                className="z-btn z-btn-primary z-btn-sm"
              >
                Recalculate Scores
              </button>
            )}
          </div>
        }
      />

      {/* Top 3 Summary Strip */}
      {!loading && top3.length > 0 && (
        <div className="z-panel mb-6 grid grid-cols-1 divide-y divide-[#E2E3DE] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {top3.map((performer) => (
            <div key={performer._id} className="flex items-center justify-between p-5">
              <div className="min-w-0">
                <span className="font-mono text-xs font-semibold text-[#0F4C45]">
                  RANK #{performer.rank}
                </span>
                <p className="mt-1 truncate font-heading text-base font-semibold text-[#14191F]">
                  {performer.employeeId?.name || "Unknown"}
                </p>
              </div>
              <div className="text-right">
                <p className="font-heading text-2xl font-semibold tabular-nums text-[#14191F]">
                  {performer.finalScore.toFixed(0)}
                </p>
                <p className="text-xs text-[#5D6775]">points</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Full Rankings Table */}
      <div className="z-panel overflow-hidden">
        <div className="z-table-wrap">
          <table className="z-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Employee</th>
                <th>Final Score</th>
                <th>Attendance (40%)</th>
                <th>Tasks (30%)</th>
                <th>Leaves (15%)</th>
                <th>HR Rating (15%)</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm text-[#5D6775]">
                    Loading leaderboard...
                  </td>
                </tr>
              ) : leaderboard.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm text-[#5D6775]">
                    No performance records generated for this period yet.
                  </td>
                </tr>
              ) : (
                leaderboard.map((entry) => (
                  <tr key={entry._id}>
                    <td className="font-mono font-semibold text-[#4A5562]">
                      #{entry.rank}
                    </td>
                    <td>
                      <p className="font-medium text-[#14191F]">
                        {entry.employeeId?.name || "Unknown"}
                      </p>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {entry.bonusesApplied?.length > 0 && (
                          <span className="z-badge z-badge-success">
                            Bonuses
                          </span>
                        )}
                        {entry.penaltiesApplied?.length > 0 && (
                          <span className="z-badge z-badge-danger">
                            Penalties
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="font-mono text-base font-semibold tabular-nums text-[#0F4C45]">
                      {entry.finalScore.toFixed(0)}
                    </td>
                    <td className="font-mono text-xs tabular-nums">
                      <span className="font-semibold text-[#14191F]">
                        {entry.attendanceScore.toFixed(0)}
                      </span>
                      <span className="block text-[#5D6775]">
                        {entry.breakdown.presentDays}/{entry.breakdown.workingDays} P
                      </span>
                    </td>
                    <td className="font-mono text-xs tabular-nums">
                      <span className="font-semibold text-[#14191F]">
                        {entry.taskScore.toFixed(0)}
                      </span>
                      <span className="block text-[#5D6775]">
                        {entry.breakdown.completedTasks}/{entry.breakdown.totalTasks} done
                      </span>
                    </td>
                    <td className="font-mono text-xs tabular-nums">
                      <span className="font-semibold text-[#14191F]">
                        {entry.leaveScore.toFixed(0)}
                      </span>
                      <span className="block text-[#5D6775]">
                        LWP: {entry.breakdown.lwpLeaves}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-semibold text-[#854D0E]">
                          {entry.hrRating}/5
                        </span>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPerfId(entry._id);
                              setRatingVal(entry.hrRating);
                              setShowRatingModal(true);
                            }}
                            className="text-xs font-medium text-[#0F4C45] hover:underline"
                          >
                            Edit
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showRatingModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14191F]/45 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowRatingModal(false);
          }}
        >
          <div className="z-panel w-full max-w-sm p-6">
            <h3 className="font-heading text-lg font-semibold text-[#14191F]">
              Adjust HR Rating
            </h3>
            <p className="mt-1 text-xs text-[#5D6775]">
              HR rating accounts for 15% of the employee&apos;s monthly score.
            </p>
            <div className="mt-4 space-y-4">
              <div>
                <label className="z-label">Rating (1–5)</label>
                <input
                  type="range"
                  min="1"
                  max="5"
                  step="1"
                  value={ratingVal}
                  onChange={(e) => setRatingVal(Number(e.target.value))}
                  className="w-full accent-[#0F4C45]"
                />
                <p className="mt-2 text-center font-mono text-xl font-semibold text-[#0F4C45]">
                  {ratingVal} / 5
                </p>
              </div>
              <div className="flex justify-end gap-2 border-t border-[#ECECE8] pt-4">
                <button
                  type="button"
                  onClick={() => setShowRatingModal(false)}
                  className="z-btn z-btn-secondary z-btn-sm"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={saveRating}
                  className="z-btn z-btn-primary z-btn-sm"
                >
                  Save Rating
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Leaderboard;
