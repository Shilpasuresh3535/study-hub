import React, { useCallback, useEffect, useState } from "react";
import { api } from "./api.js";
import { AuthPanel } from "./components/AuthPanel.jsx";
import { ExamScoresView } from "./components/ExamScoresView.jsx";
import { MaterialsView } from "./components/MaterialsView.jsx";
import { TutorPanel } from "./components/TutorPanel.jsx";

const CATEGORIES = [
  { id: "testpapers", label: "Test Papers" },
  { id: "summaries", label: "Summaries" },
  { id: "notes", label: "Notes" },
  { id: "tutorials", label: "Tutorials" },
  { id: "exam_scores", label: "Exam Scores" },
];

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem("studyhub_token") || "");
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("studyhub_user");
    return saved ? JSON.parse(saved) : null;
  });

  const [subjects, setSubjects] = useState([]);
  const [activeSubjectId, setActiveSubjectId] = useState("");
  const [activeCategory, setActiveCategory] = useState("notes");
  const [materials, setMaterials] = useState([]);
  const [scoresData, setScoresData] = useState(null);

  const [newSubjCode, setNewSubjCode] = useState("");
  const [newSubjName, setNewSubjName] = useState("");
  const [newSubjDesc, setNewSubjDesc] = useState("");
  const [subjErr, setSubjErr] = useState("");

  const loadSubjects = useCallback(async () => {
    const data = await api.getSubjects();
    setSubjects(data.subjects || []);
    setActiveSubjectId((prev) => prev || data.subjects?.[0]?.id || "");
  }, []);

  const loadActiveData = useCallback(async () => {
    if (!activeSubjectId) return;
    if (activeCategory === "exam_scores") {
      if (token) {
        const sData = await api.getScores(activeSubjectId, token);
        setScoresData(sData);
      } else {
        setScoresData(null);
      }
    } else {
      const mData = await api.getMaterials(activeSubjectId, activeCategory);
      setMaterials(mData.materials || []);
    }
  }, [activeSubjectId, activeCategory, token]);

  useEffect(() => {
    loadSubjects();
  }, [loadSubjects]);

  useEffect(() => {
    loadActiveData();
  }, [loadActiveData]);

  function handleAuthSuccess({ token: t, user: u }) {
    setToken(t);
    setUser(u);
    localStorage.setItem("studyhub_token", t);
    localStorage.setItem("studyhub_user", JSON.stringify(u));
  }

  function handleLogout() {
    setToken("");
    setUser(null);
    setScoresData(null);
    localStorage.removeItem("studyhub_token");
    localStorage.removeItem("studyhub_user");
  }

  async function handleCreateSubject(e) {
    e.preventDefault();
    setSubjErr("");
    try {
      const { subject } = await api.createSubject(
        { code: newSubjCode, name: newSubjName, description: newSubjDesc },
        token
      );
      setNewSubjCode("");
      setNewSubjName("");
      setNewSubjDesc("");
      await loadSubjects();
      setActiveSubjectId(subject.id);
    } catch (err) {
      setSubjErr(err.message);
    }
  }

  const activeSubject = subjects.find((s) => s.id === activeSubjectId);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">SH</span>
          <div>
            <strong>StudyHub</strong>
            <small>Multi-Subject Learning Portal &amp; Guarded Tutor</small>
          </div>
        </div>
        <AuthPanel user={user} onAuthSuccess={handleAuthSuccess} onLogout={handleLogout} />
      </header>

      <div className="workspace">
        <aside className="sidebar">
          <div className="sidebar-head">
            <h3>Subjects</h3>
            <span className="count-pill">{subjects.length}</span>
          </div>
          <div className="subject-list">
            {subjects.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`subject-btn ${s.id === activeSubjectId ? "active" : ""}`}
                onClick={() => setActiveSubjectId(s.id)}
              >
                <span className="subj-code">{s.code}</span>
                <span className="subj-name">{s.name}</span>
              </button>
            ))}
          </div>

          {user?.role === "teacher" && (
            <form className="new-subj-form" onSubmit={handleCreateSubject}>
              <h4>+ Add Subject</h4>
              <input
                type="text"
                placeholder="Code (e.g. CS-601)"
                value={newSubjCode}
                onChange={(e) => setNewSubjCode(e.target.value)}
                required
              />
              <input
                type="text"
                placeholder="Subject name"
                value={newSubjName}
                onChange={(e) => setNewSubjName(e.target.value)}
                required
              />
              <input
                type="text"
                placeholder="Short description"
                value={newSubjDesc}
                onChange={(e) => setNewSubjDesc(e.target.value)}
              />
              {subjErr && <div className="err-msg">{subjErr}</div>}
              <button className="btn btn-sm btn-primary" type="submit">
                Create Subject
              </button>
            </form>
          )}
        </aside>

        <main className="main-content">
          {activeSubject ? (
            <>
              <div className="subject-banner card">
                <div>
                  <span className="subj-code-lg">{activeSubject.code}</span>
                  <h1>{activeSubject.name}</h1>
                  <p>{activeSubject.description || "Course workspace across test papers, summaries, notes, tutorials, and exam scores."}</p>
                </div>
              </div>

              <div className="category-tabs" role="tablist">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    className={`tab-btn ${activeCategory === cat.id ? "active" : ""}`}
                    onClick={() => setActiveCategory(cat.id)}
                  >
                    <span>{cat.label}</span>
                    <span className="tab-count">{activeSubject.counts?.[cat.id] ?? 0}</span>
                  </button>
                ))}
              </div>

              {activeCategory === "exam_scores" ? (
                <ExamScoresView
                  subject={activeSubject}
                  scoresData={scoresData}
                  user={user}
                  token={token}
                  onRefresh={() => {
                    loadActiveData();
                    loadSubjects();
                  }}
                />
              ) : (
                <MaterialsView
                  subject={activeSubject}
                  category={activeCategory}
                  materials={materials}
                  user={user}
                  token={token}
                  onRefresh={() => {
                    loadActiveData();
                    loadSubjects();
                  }}
                />
              )}
            </>
          ) : (
            <div className="empty-state">Loading subjects...</div>
          )}
        </main>

        {activeSubject && <TutorPanel subject={activeSubject} user={user} token={token} />}
      </div>
    </div>
  );
}
