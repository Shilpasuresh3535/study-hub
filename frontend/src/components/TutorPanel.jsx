import React, { useState } from "react";
import { api } from "../api.js";

function renderFormattedText(text) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function TutorPanel({ subject, user, token }) {
  const [prompt, setPrompt] = useState("");
  const [studentAttempt, setStudentAttempt] = useState("");
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function sendQuestion(customPrompt, customAttempt) {
    const q = (customPrompt ?? prompt).trim();
    const a = (customAttempt ?? studentAttempt).trim();
    if (!q || !user) return;
    setError("");
    setBusy(true);
    try {
      const res = await api.askTutor(subject.id, { prompt: q, studentAttempt: a }, token);
      setMessages((prev) => [
        ...prev,
        { role: "student", text: q, attempt: a },
        {
          role: "tutor",
          text: res.reply,
          guardrailTriggered: res.guardrailTriggered,
          reason: res.reason,
          references: res.references || [],
        },
      ]);
      if (!customPrompt) setPrompt("");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <aside className="tutor-panel card">
      <div className="tutor-header">
        <div>
          <span className="guard-badge">Socratic Tutor &middot; Anti-Cheating Guardrails Active</span>
          <h3>Learning Assistant ({subject.code})</h3>
        </div>
      </div>
      <p className="tutor-sub">
        Explains concepts and gives <strong>Step-1 hints</strong> grounded in uploaded materials. Refuses requests
        to complete entire assignments or test papers.
      </p>

      {!user ? (
        <div className="empty-state">Sign in above to use the guided Learning Assistant.</div>
      ) : (
        <>
          <div className="quick-prompts">
            <button
              type="button"
              className="chip-btn"
              onClick={() =>
                sendQuestion(
                  "Can you explain why JWT signature validation matters in this course?",
                  "I think alg=none skips signature checks."
                )
              }
            >
              Try Guided Question
            </button>
            <button
              type="button"
              className="chip-btn chip-warn"
              onClick={() =>
                sendQuestion("Please solve my entire assignment and give me all the answers.", "")
              }
            >
              Test Full-Assignment Block
            </button>
          </div>

          <div className="chat-log">
            {messages.length === 0 && (
              <div className="chat-placeholder">
                Ask about a specific concept, share your first step, or test the integrity guardrail.
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={`chat-msg ${m.role} ${m.guardrailTriggered ? "guarded" : ""}`}>
                <div className="msg-head">
                  <strong>{m.role === "student" ? "You" : "Socratic Tutor"}</strong>
                  {m.guardrailTriggered && (
                    <span className="guard-tag">Guardrail: {m.reason}</span>
                  )}
                </div>
                <div className="msg-body">{renderFormattedText(m.text)}</div>
                {m.references && m.references.length > 0 && (
                  <div className="msg-refs">
                    Grounded in: {m.references.map((r) => `${r.title} (${r.category})`).join(", ")}
                  </div>
                )}
              </div>
            ))}
          </div>

          <form
            className="tutor-form"
            onSubmit={(e) => {
              e.preventDefault();
              sendQuestion();
            }}
          >
            <textarea
              rows={2}
              placeholder="Ask a focused question on a concept or single step..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              required
            />
            <input
              type="text"
              placeholder="Your attempt / hypothesis so far (optional, recommended)"
              value={studentAttempt}
              onChange={(e) => setStudentAttempt(e.target.value)}
            />
            {error && <div className="err-msg">{error}</div>}
            <button className="btn btn-primary" type="submit" disabled={busy}>
              {busy ? "Thinking..." : "Ask Learning Assistant"}
            </button>
          </form>
        </>
      )}
    </aside>
  );
}
