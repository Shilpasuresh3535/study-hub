import React, { useCallback, useEffect, useState } from "react";
import { api } from "./api.js";
import { AuthPanel } from "./components/AuthPanel.jsx";
import { ExamScoresView } from "./components/ExamScoresView.jsx";
import { MaterialsView } from "./components/MaterialsView.jsx";
import { TutorPanel } from "./components/TutorPanel.jsx";
import { CATEGORY_META, getSubjectTheme, IMAGES } from "./theme.js";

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

  async function handleQuickDemo(demoEmail, demoPass) {
    const data = await api.login(demoEmail, demoPass);
    handleAuthSuccess(data);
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

  const activeIndex = subjects.findIndex((s) => s.id === activeSubjectId);
  const activeSubject = subjects[activeIndex] || null;
  const activeTheme = getSubjectTheme(activeSubject, Math.max(0, activeIndex));

  const totalItemsInSubject = activeSubject
    ? Object.values(activeSubject.counts || {}).reduce((acc, v) => acc + v, 0)
    : 0;
  const completedModules = Math.min(10, Math.max(2, totalItemsInSubject));

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">SH</span>
          <div>
            <strong>StudyHub</strong>
            <small>Colorful Multi-Subject Learning &amp; Guarded Tutor</small>
          </div>
        </div>
        <AuthPanel user={user} onAuthSuccess={handleAuthSuccess} onLogout={handleLogout} />
      </header>

      <div className="workspace">
        <aside className="sidebar">
          <div className="journey-mini-card">
            <div className="journey-arc-bg">
              <img className="journey-photo" src={IMAGES.heroStudent} alt="Student learning journey" />
            </div>
            <div className="journey-mini-copy">
              <span className="journey-tag">Learning Journey</span>
              <strong>{user ? `Welcome back, ${user.name.split(" ")[0]}!` : "Thrilled to Join Your Learning Journey!"}</strong>
              {!user && (
                <button
                  type="button"
                  className="btn btn-sm btn-magenta journey-btn"
                  onClick={() => handleQuickDemo("student@studyhub.edu", "StudentPass123!")}
                >
                  Continue as Student &rarr;
                </button>
              )}
            </div>
          </div>

          <div className="sidebar-head">
            <h3>All Subjects</h3>
            <span className="count-pill">{subjects.length}</span>
          </div>
          <div className="subject-list">
            {subjects.map((s, idx) => {
              const sTheme = getSubjectTheme(s, idx);
              const total = Object.values(s.counts || {}).reduce((a, b) => a + b, 0);
              return (
                <button
                  key={s.id}
                  type="button"
                  className={`subject-btn ${s.id === activeSubjectId ? "active" : ""}`}
                  style={
                    s.id === activeSubjectId
                      ? { background: sTheme.tint, borderColor: sTheme.accent }
                      : undefined
                  }
                  onClick={() => setActiveSubjectId(s.id)}
                >
                  <img className="subj-thumb" src={sTheme.image} alt={s.name} />
                  <div className="subj-info">
                    <div className="subj-meta-row">
                      <span
                        className="subj-code"
                        style={{ background: sTheme.pillBg, color: sTheme.accent }}
                      >
                        {s.code}
                      </span>
                      <span className="subj-total">{total} items</span>
                    </div>
                    <span className="subj-name">{s.name}</span>
                  </div>
                </button>
              );
            })}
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
              <button className="btn btn-sm btn-magenta" type="submit">
                Create Subject
              </button>
            </form>
          )}
        </aside>

        <main className="main-content">
          {activeSubject ? (
            <>
              <div className="subject-banner card" style={{ background: activeTheme.tint }}>
                <div className="banner-left">
                  <div className="banner-pills">
                    <span
                      className="subj-code-lg"
                      style={{ background: "#ffffffcc", color: activeTheme.accent }}
                    >
                      {activeSubject.code}
                    </span>
                    <span className="live-pill">
                      <span className="live-dot" /> {activeTheme.badge}
                    </span>
                  </div>
                  <h1>{activeSubject.name}</h1>
                  <p>
                    {activeSubject.description ||
                      "Course workspace across test papers, summaries, notes, tutorials, and exam scores."}
                  </p>
                  <div className="banner-footer-row">
                    <div className="prof-pill">
                      <img
                        className="prof-avatar"
                        src={IMAGES.teacherAvatar}
                        alt={activeSubject.teacherName || "Professor"}
                      />
                      <span>{activeSubject.teacherName || "Prof. Elena Weber"}</span>
                    </div>
                    <div className="progress-pill">
                      <span className="progress-label">
                        Resources {totalItemsInSubject}/10
                      </span>
                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{ width: `${completedModules * 10}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="banner-media">
                  <img
                    className="banner-cover-img"
                    src={activeTheme.image}
                    alt={activeSubject.name}
                  />
                </div>
              </div>

              <div className="category-tabs" role="tablist">
                {CATEGORIES.map((cat) => {
                  const cMeta = CATEGORY_META[cat.id];
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      className={`tab-btn ${activeCategory === cat.id ? "active" : ""}`}
                      onClick={() => setActiveCategory(cat.id)}
                    >
                      <span
                        className="tab-icon"
                        style={
                          activeCategory === cat.id
                            ? undefined
                            : { background: cMeta.pastelBg, color: cMeta.color }
                        }
                      >
                        {cMeta.icon}
                      </span>
                      <span>{cat.label}</span>
                      <span className="tab-count">{activeSubject.counts?.[cat.id] ?? 0}</span>
                    </button>
                  );
                })}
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
