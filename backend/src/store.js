import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = path.join(__dirname, "..", "data");
export const UPLOADS_DIR = path.join(__dirname, "..", "uploads");
const STORE_PATH = path.join(DATA_DIR, "store.json");

export const MATERIAL_CATEGORIES = ["testpapers", "summaries", "notes", "tutorials"];
export const ALL_CATEGORIES = [...MATERIAL_CATEGORIES, "exam_scores"];

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  const [salt, key] = storedHash.split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function createSeedStore() {
  return {
    users: [
      {
        id: "u-teacher-1",
        name: "Prof. Elena Weber",
        email: "teacher@studyhub.edu",
        role: "teacher",
        passwordHash: hashPassword("TeacherPass123!"),
      },
      {
        id: "u-student-1",
        name: "Shilpa Suresh",
        email: "student@studyhub.edu",
        role: "student",
        passwordHash: hashPassword("StudentPass123!"),
      },
    ],
    subjects: [
      {
        id: "subj-cybersecurity",
        code: "CS-501",
        name: "Cybersecurity & Secure Systems",
        description: "Authentication, applied cryptography, threat modeling, and web/API security.",
        teacherName: "Prof. Elena Weber",
      },
      {
        id: "subj-algorithms",
        code: "CS-302",
        name: "Algorithms & Data Structures",
        description: "Graph algorithms, dynamic programming, amortized analysis, and complexity.",
        teacherName: "Prof. Elena Weber",
      },
      {
        id: "subj-ml-foundations",
        code: "CS-410",
        name: "Machine Learning Foundations",
        description: "Supervised learning, gradient optimization, generalization, and evaluation.",
        teacherName: "Prof. Elena Weber",
      },
      {
        id: "subj-databases",
        code: "CS-320",
        name: "Database Systems",
        description: "Relational algebra, SQL indexing, transactions, and concurrency control.",
        teacherName: "Prof. Elena Weber",
      },
    ],
    materials: [
      {
        id: "mat-1",
        subjectId: "subj-cybersecurity",
        category: "notes",
        title: "Week 3 Notes: OAuth2, JWT & Session Hijacking",
        content:
          "Key concepts: Always validate JWT signature algorithms with an explicit allowlist (never accept alg=none). Use short-lived access tokens, HttpOnly cookies or secure token storage, and PKCE for OAuth2 public clients.",
        fileName: null,
        mimeType: "text/plain",
        uploadedBy: "Prof. Elena Weber",
        createdAt: "2026-11-10T10:00:00.000Z",
      },
      {
        id: "mat-2",
        subjectId: "subj-cybersecurity",
        category: "summaries",
        title: "Midterm Summary: Symmetric vs Asymmetric Crypto",
        content:
          "AES-GCM provides authenticated encryption (confidentiality + integrity). Never reuse nonces with the same key. Use Argon2id or bcrypt with per-user random salts for password storage.",
        fileName: null,
        mimeType: "text/plain",
        uploadedBy: "Prof. Elena Weber",
        createdAt: "2026-11-14T12:30:00.000Z",
      },
      {
        id: "mat-3",
        subjectId: "subj-cybersecurity",
        category: "tutorials",
        title: "Tutorial 4: Parameterized Queries & Burp Suite Inspection",
        content:
          "Practice spotting parameter tampering in JSON payloads. Never concatenate user input into SQL strings; bind parameters cleanly and enforce server-side ownership checks.",
        fileName: null,
        mimeType: "text/plain",
        uploadedBy: "Prof. Elena Weber",
        createdAt: "2026-11-18T09:15:00.000Z",
      },
      {
        id: "mat-4",
        subjectId: "subj-cybersecurity",
        category: "testpapers",
        title: "Past Paper 2025: Network & Web Security (Practice)",
        content:
          "Q1 (10 pts): Explain why ECB mode leaks plaintext structure. Q2 (15 pts): Given an API endpoint /api/invoices/:id, identify the IDOR vulnerability and propose a fix.",
        fileName: null,
        mimeType: "text/plain",
        uploadedBy: "Prof. Elena Weber",
        createdAt: "2026-11-22T15:00:00.000Z",
      },
      {
        id: "mat-5",
        subjectId: "subj-algorithms",
        category: "notes",
        title: "Dijkstra & Bellman-Ford Shortest Paths",
        content:
          "Dijkstra requires non-negative edge weights and runs in O((V + E) log V) with a binary heap. Negative edges require Bellman-Ford in O(VE), which also detects negative cycles.",
        fileName: null,
        mimeType: "text/plain",
        uploadedBy: "Prof. Elena Weber",
        createdAt: "2026-11-12T11:00:00.000Z",
      },
      {
        id: "mat-6",
        subjectId: "subj-ml-foundations",
        category: "summaries",
        title: "Bias-Variance Tradeoff & Cross-Validation",
        content:
          "High bias leads to underfitting; high variance leads to overfitting. Always keep a strict held-out test split untouched until final evaluation to avoid data leakage.",
        fileName: null,
        mimeType: "text/plain",
        uploadedBy: "Prof. Elena Weber",
        createdAt: "2026-11-16T14:00:00.000Z",
      },
    ],
    examScores: [
      {
        id: "sc-1",
        subjectId: "subj-cybersecurity",
        studentName: "Shilpa Suresh",
        studentEmail: "student@studyhub.edu",
        examTitle: "Midterm Exam",
        score: 91,
        maxScore: 100,
        gradedBy: "Prof. Elena Weber",
        gradedAt: "2026-11-25T16:00:00.000Z",
      },
      {
        id: "sc-2",
        subjectId: "subj-cybersecurity",
        studentName: "Alex Meyer",
        studentEmail: "alex@studyhub.edu",
        examTitle: "Midterm Exam",
        score: 78,
        maxScore: 100,
        gradedBy: "Prof. Elena Weber",
        gradedAt: "2026-11-25T16:00:00.000Z",
      },
      {
        id: "sc-3",
        subjectId: "subj-algorithms",
        studentName: "Shilpa Suresh",
        studentEmail: "student@studyhub.edu",
        examTitle: "Quiz 1: Graph Algorithms",
        score: 46,
        maxScore: 50,
        gradedBy: "Prof. Elena Weber",
        gradedAt: "2026-11-20T10:30:00.000Z",
      },
    ],
  };
}

export function ensureStorage(customStorePath) {
  const target = customStorePath || STORE_PATH;
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  if (!fs.existsSync(target)) {
    const seed = createSeedStore();
    fs.writeFileSync(target, JSON.stringify(seed, null, 2));
  }
  return target;
}

export function readStore(customStorePath) {
  const target = ensureStorage(customStorePath);
  return JSON.parse(fs.readFileSync(target, "utf8"));
}

export function writeStore(data, customStorePath) {
  const target = ensureStorage(customStorePath);
  const tmpPath = `${target}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2));
  fs.renameSync(tmpPath, target);
}
