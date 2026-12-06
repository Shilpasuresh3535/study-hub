import React, { useState } from "react";
import { api } from "../api.js";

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
        Sign in as a <strong>Student</strong> or <strong>Teacher</strong> (use Demo buttons above) to view exam scores and class statistics.
      </div>
    );
  }

  const { scores = [], summary = { count: 0, averagePct: 0, highestPct: 0 } } = scoresData || {};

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
      <div className="stats-row">
        <div className="stat-box">
          <span className="stat-label">Recorded Grades</span>
          <strong>{summary.count}</strong>
        </div>
        <div className="stat-box">
          <span className="stat-label">Class Average</span>
          <strong>{summary.averagePct}%</strong>
        </div>
        <div className="stat-box">
          <span className="stat-label">Highest Score</span>
          <strong>{summary.highestPct}%</strong>
        </div>
      </div>

      {user.role === "teacher" && (
        <form className="card upload-card" onSubmit={handleAddScore}>
          <div className="card-head">
            <h4>Record Exam Score</h4>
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
            <button className="btn btn-primary" type="submit" disabled={busy}>
              {busy ? "Saving..." : "Publish Score"}
            </button>
          </div>
        </form>
      )}

      {scores.length === 0 ? (
        <div className="empty-state">No exam scores recorded for your account in this subject yet.</div>
      ) : (
        <div className="card table-card">
          <table className="scores-table">
            <thead>
              <tr>
                <th>Exam</th>
                <th>Student</th>
                <th>Score</th>
                <th>Percentage</th>
                <th>Graded By</th>
              </tr>
            </thead>
            <tbody>
              {scores.map((s) => {
                const pct = ((100 * s.score) / s.maxScore).toFixed(1);
                return (
                  <tr key={s.id}>
                    <td><strong>{s.examTitle}</strong></td>
                    <td>{s.studentName}</td>
                    <td>{s.score} / {s.maxScore}</td>
                    <td><span className="pct-pill">{pct}%</span></td>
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
