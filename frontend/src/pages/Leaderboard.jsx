import React, { useState, useEffect } from "react";
import API from "../services/api";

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
      const res = await API.get(
        `/performance/leaderboard?month=${month}&year=${year}`
      );
      setLeaderboard(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error("Error fetching performance records:", error);
    } finally {
      setLoading(false);
    }
  };

  const calculateLeaderboard = async () => {
    try {
      if (
        !window.confirm(
          "Update performance scores for this month based on attendance, tasks, and leave records?"
        )
      ) {
        return;
      }
      setLoading(true);
      await API.post("/performance/generate", { month, year });
      alert("Performance scores updated.");
      fetchLeaderboard();
    } catch (error) {
      const errorMsg =
        error.response?.data?.message ||
        error.message ||
        "Error updating scores";
      alert(`Unable to update performance scores: ${errorMsg}`);
    } finally {
      setLoading(false);
    }
  };

  const saveRating = async () => {
    try {
      await API.patch("/performance/rating", {
        perfId: selectedPerfId,
        rating: ratingVal,
      });
      setShowRatingModal(false);
      fetchLeaderboard();
    } catch {
      alert("Error saving rating");
    }
  };

  const top3 = leaderboard.slice(0, 3);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A]">
            Performance Overview
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            Weighted summary across attendance (40%), tasks (30%), leave (15%), and manager rating (15%).
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="perf-month" className="z-label">
              Month
            </label>
            <select
              id="perf-month"
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="z-input min-w-[140px]"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => (
                <option key={m} value={m}>
                  {new Date(2000, m - 1, 1).toLocaleString("default", {
                    month: "long",
                  })}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="perf-year" className="z-label">
              Year
            </label>
            <input
              id="perf-year"
              type="number"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="z-input w-28 tabular-nums"
            />
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={calculateLeaderboard}
              className="z-btn z-btn-primary"
            >
              Update Scores
            </button>
          )}
        </div>
      </div>

      {/* Top Performers Summary */}
      {!loading && top3.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {top3.map((performer) => (
            <div
              key={performer._id}
              className={`z-panel p-5 flex items-center justify-between gap-3 ${
                performer.rank === 1 ? "border-[#1D4ED8]" : ""
              }`}
            >
              <div className="min-w-0">
                <span
                  className={
                    performer.rank === 1
                      ? "z-badge z-badge-success"
                      : "z-badge z-badge-info"
                  }
                >
                  Rank #{performer.rank}
                </span>
                <p className="text-base font-semibold text-[#0F172A] truncate mt-2">
                  {performer.employeeId?.name || "Unknown"}
                </p>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-2xl font-semibold text-[#1D4ED8] tabular-nums">
                  {performer.finalScore.toFixed(0)}
                </p>
                <p className="text-xs text-[#475569]">points</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Full Table */}
      <section className="z-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="z-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Employee</th>
                <th>Overall Score</th>
                <th>Attendance (40%)</th>
                <th>Tasks (30%)</th>
                <th>Leave (15%)</th>
                <th>HR Rating (15%)</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="text-center py-10 text-sm text-[#475569]">
                    Loading performance records...
                  </td>
                </tr>
              ) : leaderboard.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-10 text-sm text-[#475569]">
                    No performance records found for this period.
                    {isAdmin ? " Select Update Scores to compute monthly totals." : ""}
                  </td>
                </tr>
              ) : (
                leaderboard.map((entry) => (
                  <tr key={entry._id}>
                    <td className="font-semibold text-[#475569] tabular-nums">
                      #{entry.rank}
                    </td>
                    <td>
                      <p className="font-medium text-[#0F172A]">
                        {entry.employeeId?.name || "Unknown"}
                      </p>
                      {(entry.bonusesApplied?.length > 0 ||
                        entry.penaltiesApplied?.length > 0) && (
                        <div className="flex flex-wrap gap-1.5 mt-1">
                          {entry.bonusesApplied?.length > 0 && (
                            <span
                              className="z-badge z-badge-success"
                              title={entry.bonusesApplied.join(", ")}
                            >
                              Recognition bonus
                            </span>
                          )}
                          {entry.penaltiesApplied?.length > 0 && (
                            <span
                              className="z-badge z-badge-warn"
                              title={entry.penaltiesApplied.join(", ")}
                            >
                              Deduction applied
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="font-semibold text-[#1D4ED8] text-base tabular-nums">
                      {entry.finalScore.toFixed(0)}
                    </td>
                    <td className="tabular-nums">
                      <span className="font-medium text-[#0F172A]">
                        {entry.attendanceScore.toFixed(0)}
                      </span>
                      <span className="text-xs text-[#475569] block">
                        {entry.breakdown.presentDays}/{entry.breakdown.workingDays} days
                      </span>
                    </td>
                    <td className="tabular-nums">
                      <span className="font-medium text-[#0F172A]">
                        {entry.taskScore.toFixed(0)}
                      </span>
                      <span className="text-xs text-[#475569] block">
                        {entry.breakdown.completedTasks}/{entry.breakdown.totalTasks} done
                      </span>
                    </td>
                    <td className="tabular-nums">
                      <span className="font-medium text-[#0F172A]">
                        {entry.leaveScore.toFixed(0)}
                      </span>
                      <span className="text-xs text-[#475569] block">
                        Unpaid: {entry.breakdown.lwpLeaves}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center gap-3 tabular-nums">
                        <span className="font-medium text-[#0F172A]">
                          {entry.hrRating} / 5
                        </span>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPerfId(entry._id);
                              setRatingVal(entry.hrRating);
                              setShowRatingModal(true);
                            }}
                            className="text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] underline"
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
      </section>

      {/* Rating Modal */}
      {showRatingModal && (
        <div
          className="fixed inset-0 bg-[#0F172A]/45 flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rating-modal-title"
        >
          <div className="bg-white border border-[#E2E8F0] rounded-lg w-full max-w-sm p-6 space-y-4">
            <div>
              <h2 id="rating-modal-title" className="text-lg font-semibold text-[#0F172A]">
                Adjust Manager Rating
              </h2>
              <p className="text-xs text-[#475569] mt-1">
                Ratings contribute 15% of the monthly score.
              </p>
            </div>

            <div>
              <label htmlFor="rating-range" className="z-label">
                Rating (1–5)
              </label>
              <input
                id="rating-range"
                type="range"
                min="1"
                max="5"
                step="1"
                value={ratingVal}
                onChange={(e) => setRatingVal(Number(e.target.value))}
                className="w-full accent-[#1D4ED8]"
              />
              <p className="text-center mt-2 text-lg font-semibold text-[#0F172A] tabular-nums">
                {ratingVal} out of 5
              </p>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setShowRatingModal(false)}
                className="z-btn z-btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveRating}
                className="z-btn z-btn-primary"
              >
                Save Rating
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Leaderboard;
