import React, { useState } from "react";
import { api } from "../api.js";

export function AuthPanel({ user, onAuthSuccess, onLogout }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("student");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function quickLogin(demoEmail, demoPass) {
    setError("");
    setBusy(true);
    try {
      const data = await api.login(demoEmail, demoPass);
      onAuthSuccess(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const data =
        mode === "login"
          ? await api.login(email, password)
          : await api.register({ name, email, password, role });
      onAuthSuccess(data);
      setPassword("");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (user) {
    return (
      <div className="auth-status">
        <span className={`role-badge ${user.role}`}>{user.role.toUpperCase()}</span>
        <span className="user-name">{user.name}</span>
        <button className="btn btn-sm btn-ghost" onClick={onLogout}>
          Sign Out
        </button>
      </div>
    );
  }

  return (
    <div className="auth-bar">
      <div className="demo-btns">
        <span className="muted-label">Quick Demo:</span>
        <button
          type="button"
          className="btn btn-sm btn-accent"
          disabled={busy}
          onClick={() => quickLogin("teacher@studyhub.edu", "TeacherPass123!")}
        >
          Demo Teacher
        </button>
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          disabled={busy}
          onClick={() => quickLogin("student@studyhub.edu", "StudentPass123!")}
        >
          Demo Student
        </button>
      </div>
      <form className="auth-inline-form" onSubmit={handleSubmit}>
        {mode === "register" && (
          <>
            <input
              type="text"
              placeholder="Full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="student">Student</option>
              <option value="teacher">Teacher</option>
            </select>
          </>
        )}
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button className="btn btn-sm btn-primary" type="submit" disabled={busy}>
          {mode === "login" ? "Sign In" : "Register"}
        </button>
        <button
          type="button"
          className="link-btn"
          onClick={() => setMode(mode === "login" ? "register" : "login")}
        >
          {mode === "login" ? "Create account" : "Have account?"}
        </button>
      </form>
      {error && <div className="err-inline">{error}</div>}
    </div>
  );
}
