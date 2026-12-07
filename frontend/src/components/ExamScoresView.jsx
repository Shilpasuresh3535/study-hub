import React, { useState } from "react";
import { api } from "../api.js";
import { IMAGES } from "../theme.js";

const BAR_PALETTES = [
  { className: "stripe-mint", label: "Class Avg" },
  { className: "stripe-amber", label: "Peak Score" },
  { className: "stripe-magenta", label: "Pass Rate" },
  { className: "stripe-sky", label: "Goal 95%" },
];

export function ExamScoresView({ subject, scoresData, user, token, onRefresh }) {
  const [studentName, setStudentName] = useState("Shilpa Suresh");
  const [studentEmail, setStudentEmail] = useState("student@studyhub.edu");
  const [examTitle, setExamTitle] = useState("");
  const [score, setScore] = useState("");
  const [maxScore, setMaxScore] = useState("100");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!user) {
    return (
      <div className="empty-state">
        <img className="empty-thumb" src={IMAGES.heroStudent} alt="Student learning" />
        <p>
          Sign in as a <strong>Student</strong> or <strong>Teacher</strong> using the Instant Demo buttons above to view exam scores and analytics.
        </p>
      </div>
    );
  }

  const { scores = [], summary = { count: 0, averagePct: 0, highestPct: 0 } } = scoresData || {};
  const passRate =
    scores.length > 0
      ? Math.round(
          (100 * scores.filter((s) => (100 * s.score) / s.maxScore >= 50).length) / scores.length
        )
      : 0;

  const barValues = [
    Math.max(18, Math.round(summary.averagePct || 0)),
    Math.max(18, Math.round(summary.highestPct || 0)),
    Math.max(18, passRate),
    95,
  ];

  async function handleAddScore(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api.addScore(
        subject.id,
        { studentName, studentEmail, examTitle, score: Number(score), maxScore: Number(maxScore) },
        token
      );
      setExamTitle("");
      setScore("");
      onRefresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="scores-section">
      <div className="card analytics-card">
        <div className="analytics-head">
          <div>
            <span className="pill-soft-purple">Course Performance</span>
            <h3>Exam Analytics &amp; Insights</h3>
          </div>
          <div className="analytics-kpis">
            <div className="kpi-chip">
              <span>Grades</span>
              <strong>{summary.count}</strong>
            </div>
            <div className="kpi-chip kpi-mint">
              <span>Average</span>
              <strong>{summary.averagePct}%</strong>
            </div>
            <div className="kpi-chip kpi-magenta">
              <span>Highest</span>
              <strong>{summary.highestPct}%</strong>
            </div>
          </div>
        </div>

        <div className="stripe-bars-grid">
          {BAR_PALETTES.map((bar, idx) => (
            <div key={bar.label} className="stripe-bar-col">
              <div className="stripe-bar-track">
                <div
                  className={`stripe-bar-fill ${bar.className}`}
                  style={{ height: `${barValues[idx]}%` }}
                />
              </div>
              <span className="stripe-bar-val">{idx === 3 ? "95%" : `${idx === 0 ? summary.averagePct : idx === 1 ? summary.highestPct : passRate}%`}</span>
              <span className="stripe-bar-label">{bar.label}</span>
            </div>
          ))}
        </div>
      </div>

      {user.role === "teacher" && (
        <form className="card upload-card pastel-upload" onSubmit={handleAddScore}>
          <div className="card-head">
            <div className="card-head-title">
              <span className="cat-icon-circle" style={{ background: "#fce7f3", color: "#be185d" }}>
                🏆
              </span>
              <h4>Record Exam Score</h4>
            </div>
            <span className="pill-tag">Teacher Grading</span>
          </div>
          <div className="score-form-grid">
            <input
              type="text"
              placeholder="Student name"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              required
            />
            <input
              type="email"
              placeholder="Student email"
              value={studentEmail}
              onChange={(e) => setStudentEmail(e.target.value)}
              required
            />
            <input
              type="text"
              placeholder="Exam title (e.g., Final Exam)"
              value={examTitle}
              onChange={(e) => setExamTitle(e.target.value)}
              required
            />
            <input
              type="number"
              min="0"
              step="0.5"
              placeholder="Score"
              value={score}
              onChange={(e) => setScore(e.target.value)}
              required
            />
            <input
              type="number"
              min="1"
              step="0.5"
              placeholder="Max"
              value={maxScore}
              onChange={(e) => setMaxScore(e.target.value)}
              required
            />
          </div>
          {error && <div className="err-msg">{error}</div>}
          <div className="form-actions">
            <button className="btn btn-magenta" type="submit" disabled={busy}>
              {busy ? "Saving..." : "Publish Score \u2192"}
            </button>
          </div>
        </form>
      )}

      {scores.length === 0 ? (
        <div className="empty-state">No exam scores recorded for your account in this subject yet.</div>
      ) : (
        <div className="card table-card">
          <div className="table-header-row">
            <h4>Past Exams &amp; Published Results</h4>
            <span className="muted-label">{scores.length} entries</span>
          </div>
          <table className="scores-table">
            <thead>
              <tr>
                <th>Exam</th>
                <th>Student</th>
                <th>Score</th>
                <th>Status / %</th>
                <th>Graded By</th>
              </tr>
            </thead>
            <tbody>
              {scores.map((s) => {
                const pct = Number(((100 * s.score) / s.maxScore).toFixed(1));
                const tone = pct >= 80 ? "good" : pct >= 60 ? "mid" : "low";
                return (
                  <tr key={s.id}>
                    <td>
                      <strong>{s.examTitle}</strong>
                    </td>
                    <td>{s.studentName}</td>
                    <td>
                      {s.score} / {s.maxScore}
                    </td>
                    <td>
                      <span className={`pct-pill ${tone}`}>{pct.toFixed(1)}%</span>
                    </td>
                    <td>{s.gradedBy}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
