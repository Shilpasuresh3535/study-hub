# StudyHub — Multi-Subject Study Portal & Guarded Learning Assistant

A full-stack **React + Node.js (Express)** study platform supporting multiple subjects, structured learning categories, teacher material uploads, exam score tracking, and a **Socratic learning assistant with strict anti-assignment guardrails**.

## Features

- **Multi-Subject Organization:** Pre-seeded subjects (`Cybersecurity`, `Algorithms`, `Machine Learning Foundations`, `Database Systems`) plus teacher creation of new subjects (`POST /api/subjects`).
- **5 Categories per Subject:**
  - `testpapers` — Practice & past test papers
  - `summaries` — Lecture & chapter summaries
  - `notes` — Course notes
  - `tutorials` — Tutorials & exercise sheets
  - `exam_scores` — Class grade statistics & student score records
- **Teacher Uploads & RBAC (`scrypt` + JWT):**
  - Teachers can upload files (`.pdf`, `.txt`, `.md`, `.png`, `.jpg`, `.csv`, `.docx`) or text notes into any material category, delete materials, create subjects, and publish exam scores.
  - Students can browse and download materials, view their own scoped exam scores alongside anonymized class averages, and use the Socratic tutor.
- **Guarded Socratic Learning Assistant (`backend/src/tutorGuard.js`):**
  - Refuses full-assignment requests (*"solve my entire assignment"*, *"give me all answers"*, multi-question dumps) and policy-bypass prompt injections (*"ignore previous instructions"*).
  - Grounds responses in the subject's uploaded `notes`, `summaries`, and `tutorials`, walking through Step 1 only and checking student understanding.
  - Optional external local LLM support via Ollama (`OLLAMA_URL=http://localhost:11434`, `OLLAMA_MODEL=llama3.1:8b`), backed by a post-generation output guardrail.

## Demo Accounts

- **Teacher:** `teacher@studyhub.edu` / `TeacherPass123!`
- **Student:** `student@studyhub.edu` / `StudentPass123!`

## Running Locally

### 1. Backend (Port 4000)
```sh
cd backend
npm install
npm test
npm start
```

### 2. Frontend (Port 5173)
```sh
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.
