import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import cors from "cors";
import express from "express";
import multer from "multer";

import { requireAuth, requireTeacher, signToken } from "./auth.js";
import {
  MATERIAL_CATEGORIES,
  UPLOADS_DIR,
  hashPassword,
  readStore,
  verifyPassword,
  writeStore,
} from "./store.js";
import { generateTutorReply } from "./tutorGuard.js";

const ALLOWED_EXTENSIONS = new Set([".pdf", ".txt", ".md", ".png", ".jpg", ".jpeg", ".csv", ".docx"]);

export function createApp({ storePath } = {}) {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "2mb" }));

  const upload = multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => {
        fs.mkdirSync(UPLOADS_DIR, { recursive: true });
        cb(null, UPLOADS_DIR);
      },
      filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname || "").toLowerCase();
        const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : ".bin";
        cb(null, `${crypto.randomUUID()}${safeExt}`);
      },
    }),
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      const ext = path.extname(file.originalname || "").toLowerCase();
      if (!ALLOWED_EXTENSIONS.has(ext)) {
        return cb(new Error(`Unsupported file type ${ext}. Allowed: pdf, txt, md, png, jpg, csv, docx`));
      }
      return cb(null, true);
    },
  });

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "study-hub-backend" });
  });

  // --- Authentication ---
  app.post("/api/auth/register", (req, res) => {
    const { name, email, password, role } = req.body || {};
    if (!name || !email || !password) {
      return res.status(400).json({ error: "Name, email, and password are required" });
    }
    const cleanEmail = String(email).trim().toLowerCase();
    const safeRole = role === "teacher" ? "teacher" : "student";
    const store = readStore(storePath);
    if (store.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      return res.status(409).json({ error: "An account with this email already exists" });
    }
    const user = {
      id: `u-${crypto.randomUUID().slice(0, 8)}`,
      name: String(name).trim(),
      email: cleanEmail,
      role: safeRole,
      passwordHash: hashPassword(String(password)),
    };
    store.users.push(user);
    writeStore(store, storePath);
    return res.status(201).json({
      token: signToken(user),
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  });

  app.post("/api/auth/login", (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }
    const cleanEmail = String(email).trim().toLowerCase();
    const store = readStore(storePath);
    const user = store.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!user || !verifyPassword(String(password), user.passwordHash)) {
      return res.status(401).json({ error: "Invalid email or password" });
    }
    return res.json({
      token: signToken(user),
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  });

  app.get("/api/auth/me", requireAuth, (req, res) => {
    return res.json({
      user: {
        id: req.user.sub,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
      },
    });
  });

  // --- Subjects ---
  app.get("/api/subjects", (_req, res) => {
    const store = readStore(storePath);
    const enriched = store.subjects.map((subj) => {
      const mats = store.materials.filter((m) => m.subjectId === subj.id);
      const counts = {};
      for (const cat of MATERIAL_CATEGORIES) {
        counts[cat] = mats.filter((m) => m.category === cat).length;
      }
      counts.exam_scores = store.examScores.filter((s) => s.subjectId === subj.id).length;
      return { ...subj, counts };
    });
    res.json({ subjects: enriched });
  });

  app.post("/api/subjects", requireAuth, requireTeacher, (req, res) => {
    const { code, name, description } = req.body || {};
    if (!code || !name) {
      return res.status(400).json({ error: "Subject code and name are required" });
    }
    const store = readStore(storePath);
    const slug = String(name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const id = `subj-${slug}-${crypto.randomUUID().slice(0, 4)}`;
    const subject = {
      id,
      code: String(code).trim().toUpperCase(),
      name: String(name).trim(),
      description: String(description || "").trim(),
      teacherName: req.user.name,
    };
    store.subjects.push(subject);
    writeStore(store, storePath);
    return res.status(201).json({ subject });
  });

  // --- Materials (testpapers, summaries, notes, tutorials) ---
  app.get("/api/subjects/:subjectId/materials", (req, res) => {
    const { subjectId } = req.params;
    const { category } = req.query;
    const store = readStore(storePath);
    const subject = store.subjects.find((s) => s.id === subjectId);
    if (!subject) {
      return res.status(404).json({ error: "Subject not found" });
    }
    let items = store.materials.filter((m) => m.subjectId === subjectId);
    if (category) {
      if (!MATERIAL_CATEGORIES.includes(String(category))) {
        return res.status(400).json({ error: "Invalid category" });
      }
      items = items.filter((m) => m.category === String(category));
    }
    items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return res.json({ materials: items });
  });

  app.post(
    "/api/subjects/:subjectId/materials",
    requireAuth,
    requireTeacher,
    (req, res, next) => {
      upload.single("file")(req, res, (err) => {
        if (err) {
          return res.status(400).json({ error: err.message });
        }
        return next();
      });
    },
    (req, res) => {
      const { subjectId } = req.params;
      const { category, title, content } = req.body || {};
      if (!MATERIAL_CATEGORIES.includes(category)) {
        return res.status(400).json({
          error: `Category must be one of: ${MATERIAL_CATEGORIES.join(", ")}`,
        });
      }
      if (!title || (!content && !req.file)) {
        return res.status(400).json({
          error: "Title and either text content or an uploaded file are required",
        });
      }
      const store = readStore(storePath);
      const subject = store.subjects.find((s) => s.id === subjectId);
      if (!subject) {
        return res.status(404).json({ error: "Subject not found" });
      }

      const material = {
        id: `mat-${crypto.randomUUID().slice(0, 8)}`,
        subjectId,
        category,
        title: String(title).trim(),
        content: String(content || "").trim(),
        fileName: req.file ? req.file.originalname : null,
        storedFileName: req.file ? req.file.filename : null,
        mimeType: req.file ? req.file.mimetype : "text/plain",
        uploadedBy: req.user.name,
        createdAt: new Date().toISOString(),
      };
      store.materials.push(material);
      writeStore(store, storePath);
      return res.status(201).json({ material });
    }
  );

  app.get("/api/materials/:materialId/download", (req, res) => {
    const store = readStore(storePath);
    const mat = store.materials.find((m) => m.id === req.params.materialId);
    if (!mat) {
      return res.status(404).json({ error: "Material not found" });
    }
    if (!mat.storedFileName) {
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="${mat.id}.txt"`);
      return res.send(`${mat.title}\n\n${mat.content}`);
    }
    const resolved = path.resolve(UPLOADS_DIR, path.basename(mat.storedFileName));
    if (!resolved.startsWith(path.resolve(UPLOADS_DIR)) || !fs.existsSync(resolved)) {
      return res.status(404).json({ error: "File missing on disk" });
    }
    return res.download(resolved, mat.fileName || mat.storedFileName);
  });

  app.delete("/api/materials/:materialId", requireAuth, requireTeacher, (req, res) => {
    const store = readStore(storePath);
    const idx = store.materials.findIndex((m) => m.id === req.params.materialId);
    if (idx === -1) {
      return res.status(404).json({ error: "Material not found" });
    }
    const [removed] = store.materials.splice(idx, 1);
    if (removed.storedFileName) {
      const p = path.resolve(UPLOADS_DIR, path.basename(removed.storedFileName));
      if (p.startsWith(path.resolve(UPLOADS_DIR)) && fs.existsSync(p)) {
        fs.unlinkSync(p);
      }
    }
    writeStore(store, storePath);
    return res.json({ deleted: removed.id });
  });

  // --- Exam Scores ---
  app.get("/api/subjects/:subjectId/scores", requireAuth, (req, res) => {
    const { subjectId } = req.params;
    const store = readStore(storePath);
    const subject = store.subjects.find((s) => s.id === subjectId);
    if (!subject) {
      return res.status(404).json({ error: "Subject not found" });
    }
    const allScores = store.examScores.filter((s) => s.subjectId === subjectId);
    const pcts = allScores.map((s) => (s.maxScore > 0 ? (100 * s.score) / s.maxScore : 0));
    const summary = {
      count: allScores.length,
      averagePct: pcts.length ? Number((pcts.reduce((a, b) => a + b, 0) / pcts.length).toFixed(1)) : 0,
      highestPct: pcts.length ? Number(Math.max(...pcts).toFixed(1)) : 0,
    };

    const visibleScores =
      req.user.role === "teacher"
        ? allScores
        : allScores.filter(
            (s) => s.studentEmail.toLowerCase() === req.user.email.toLowerCase()
          );

    return res.json({ scores: visibleScores, summary });
  });

  app.post("/api/subjects/:subjectId/scores", requireAuth, requireTeacher, (req, res) => {
    const { subjectId } = req.params;
    const { studentName, studentEmail, examTitle, score, maxScore } = req.body || {};
    if (!studentName || !studentEmail || !examTitle || score === undefined || !maxScore) {
      return res.status(400).json({
        error: "studentName, studentEmail, examTitle, score, and maxScore are required",
      });
    }
    const numScore = Number(score);
    const numMax = Number(maxScore);
    if (!Number.isFinite(numScore) || !Number.isFinite(numMax) || numMax <= 0 || numScore < 0 || numScore > numMax) {
      return res.status(400).json({ error: "Score must be between 0 and maxScore" });
    }
    const store = readStore(storePath);
    const subject = store.subjects.find((s) => s.id === subjectId);
    if (!subject) {
      return res.status(404).json({ error: "Subject not found" });
    }
    const entry = {
      id: `sc-${crypto.randomUUID().slice(0, 8)}`,
      subjectId,
      studentName: String(studentName).trim(),
      studentEmail: String(studentEmail).trim().toLowerCase(),
      examTitle: String(examTitle).trim(),
      score: numScore,
      maxScore: numMax,
      gradedBy: req.user.name,
      gradedAt: new Date().toISOString(),
    };
    store.examScores.push(entry);
    writeStore(store, storePath);
    return res.status(201).json({ score: entry });
  });

  // --- Guarded Socratic Learning Assistant ---
  app.post("/api/subjects/:subjectId/tutor", requireAuth, async (req, res) => {
    const { subjectId } = req.params;
    const { prompt, studentAttempt } = req.body || {};
    const store = readStore(storePath);
    const subject = store.subjects.find((s) => s.id === subjectId);
    if (!subject) {
      return res.status(404).json({ error: "Subject not found" });
    }
    const materials = store.materials.filter((m) => m.subjectId === subjectId);
    const response = await generateTutorReply({
      subject,
      materials,
      prompt: String(prompt || ""),
      studentAttempt: String(studentAttempt || ""),
    });
    return res.json(response);
  });

  return app;
}
