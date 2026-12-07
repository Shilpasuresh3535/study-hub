import React, { useState } from "react";
import { api } from "../api.js";
import { CATEGORY_META, IMAGES } from "../theme.js";

export function MaterialsView({ subject, category, materials, user, token, onRefresh }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const isTeacher = user?.role === "teacher";
  const meta = CATEGORY_META[category] || CATEGORY_META.notes;

  async function handleUpload(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const form = new FormData();
      form.append("category", category);
      form.append("title", title);
      form.append("content", content);
      if (file) {
        form.append("file", file);
      }
      await api.uploadMaterial(subject.id, form, token);
      setTitle("");
      setContent("");
      setFile(null);
      onRefresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id) {
    try {
      await api.deleteMaterial(id, token);
      onRefresh();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="materials-section">
      {isTeacher && (
        <form className="card upload-card pastel-upload" onSubmit={handleUpload}>
          <div className="card-head">
            <div className="card-head-title">
              <span
                className="cat-icon-circle"
                style={{ background: meta.pastelBg, color: meta.color }}
              >
                {meta.icon}
              </span>
              <h4>Upload Material to {meta.label}</h4>
            </div>
            <span className="pill-tag">Teacher Upload</span>
          </div>
          <div className="form-grid">
            <input
              type="text"
              placeholder="Title (e.g., Lecture 5 Notes or 2026 Practice Test)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <input
              type="file"
              accept=".pdf,.txt,.md,.png,.jpg,.jpeg,.csv,.docx"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </div>
          <textarea
            rows={3}
            placeholder="Summary, notes text, or instructions (required if no file is attached)..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
          {error && <div className="err-msg">{error}</div>}
          <div className="form-actions">
            <button className="btn btn-magenta" type="submit" disabled={busy}>
              {busy ? "Uploading..." : "Publish Material \u2192"}
            </button>
          </div>
        </form>
      )}

      {materials.length === 0 ? (
        <div className="empty-state">
          <img className="empty-thumb" src={IMAGES.codeBooks} alt="Study materials" />
          <p>
            No materials uploaded under <strong>{meta.label}</strong> yet.
          </p>
        </div>
      ) : (
        <div className="materials-list">
          {materials.map((m) => {
            const itemMeta = CATEGORY_META[m.category] || meta;
            return (
              <article key={m.id} className="card material-card">
                <div className="material-row-wrap">
                  <div
                    className="lesson-circle"
                    style={{ background: itemMeta.pastelBg, color: itemMeta.color }}
                  >
                    {itemMeta.icon}
                  </div>
                  <div className="material-content-col">
                    <div className="material-top">
                      <div>
                        <span
                          className="cat-badge"
                          style={{ background: itemMeta.pastelBg, color: itemMeta.color }}
                        >
                          {itemMeta.label}
                        </span>
                        <h4>{m.title}</h4>
                      </div>
                      <div className="mat-actions">
                        <a className="btn btn-sm btn-soft" href={api.downloadUrl(m.id)}>
                          {m.fileName ? `Download (${m.fileName})` : "Download .txt"}
                        </a>
                        {isTeacher && (
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            onClick={() => handleDelete(m.id)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                    {m.content && <p className="material-body">{m.content}</p>}
                    <div className="material-meta">
                      <img
                        className="mini-avatar"
                        src={IMAGES.teacherAvatar}
                        alt={m.uploadedBy}
                      />
                      <span>
                        {m.uploadedBy} &middot; {new Date(m.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
