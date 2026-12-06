import React, { useState } from "react";
import { api } from "../api.js";

export function MaterialsView({ subject, category, materials, user, token, onRefresh }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const isTeacher = user?.role === "teacher";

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
        <form className="card upload-card" onSubmit={handleUpload}>
          <div className="card-head">
            <h4>Upload Material to {category.toUpperCase()}</h4>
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
            <button className="btn btn-primary" type="submit" disabled={busy}>
              {busy ? "Uploading..." : "Publish Material"}
            </button>
          </div>
        </form>
      )}

      {materials.length === 0 ? (
        <div className="empty-state">
          No materials uploaded under <strong>{category}</strong> yet.
        </div>
      ) : (
        <div className="materials-list">
          {materials.map((m) => (
            <article key={m.id} className="card material-card">
              <div className="material-top">
                <div>
                  <span className="cat-badge">{m.category}</span>
                  <h4>{m.title}</h4>
                </div>
                <div className="mat-actions">
                  <a className="btn btn-sm btn-ghost" href={api.downloadUrl(m.id)}>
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
                Uploaded by {m.uploadedBy} &middot; {new Date(m.createdAt).toLocaleDateString()}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
