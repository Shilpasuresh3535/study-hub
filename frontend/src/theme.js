export const IMAGES = {
  heroStudent:
    "https://plus.unsplash.com/premium_photo-1683129726883-1ebc128a2148?auto=format&fit=crop&w=700&q=80",
  studentAvatar:
    "https://plus.unsplash.com/premium_photo-1681486367852-69a0fc3c6b3f?auto=format&fit=crop&w=300&q=80",
  teacherAvatar:
    "https://images.unsplash.com/photo-1758685848142-06e158cf64bc?auto=format&fit=crop&w=300&q=80",
  tutorArt:
    "https://images.unsplash.com/photo-1781717592998-302dabc93cf4?auto=format&fit=crop&w=700&q=80",
  cozyStudy:
    "https://images.unsplash.com/photo-1773332585956-2d0e8ac80cb6?auto=format&fit=crop&w=700&q=80",
  codeBooks:
    "https://images.unsplash.com/photo-1565229284535-2cbbe3049123?auto=format&fit=crop&w=700&q=80",
  cyber:
    "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=800&q=80",
  math:
    "https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=800&q=80",
  aiNeural:
    "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=800&q=80",
  databases:
    "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=800&q=80",
};

const SUBJECT_THEMES = [
  {
    key: "cyber",
    softBg: "#eef2ff",
    tint: "linear-gradient(135deg, #fce7f3 0%, #ede9fe 52%, #e0f2fe 100%)",
    pillBg: "#ede9fe",
    accent: "#6d28d9",
    badge: "Security Lab",
    image: IMAGES.cyber,
  },
  {
    key: "algo",
    softBg: "#ecfdf5",
    tint: "linear-gradient(135deg, #d1fae5 0%, #e0f2fe 55%, #f5f3ff 100%)",
    pillBg: "#d1fae5",
    accent: "#047857",
    badge: "Problem Solving",
    image: IMAGES.math,
  },
  {
    key: "ml",
    softBg: "#fdf2f8",
    tint: "linear-gradient(135deg, #fae8ff 0%, #fce7f3 50%, #fff7ed 100%)",
    pillBg: "#fce7f3",
    accent: "#c026d3",
    badge: "AI & Models",
    image: IMAGES.aiNeural,
  },
  {
    key: "db",
    softBg: "#fff7ed",
    tint: "linear-gradient(135deg, #ffedd5 0%, #fef3c7 50%, #fce7f3 100%)",
    pillBg: "#ffedd5",
    accent: "#ea580c",
    badge: "Data Systems",
    image: IMAGES.databases,
  },
  {
    key: "extra",
    softBg: "#eff6ff",
    tint: "linear-gradient(135deg, #dbeafe 0%, #f3e8ff 55%, #dcfce7 100%)",
    pillBg: "#dbeafe",
    accent: "#2563eb",
    badge: "Course Track",
    image: IMAGES.codeBooks,
  },
];

export function getSubjectTheme(subject, index = 0) {
  if (!subject) return SUBJECT_THEMES[0];
  const code = (subject.code || "").toUpperCase();
  if (code.includes("501") || code.includes("SEC")) return SUBJECT_THEMES[0];
  if (code.includes("302") || code.includes("ALG")) return SUBJECT_THEMES[1];
  if (code.includes("410") || code.includes("ML")) return SUBJECT_THEMES[2];
  if (code.includes("320") || code.includes("DB")) return SUBJECT_THEMES[3];
  return SUBJECT_THEMES[index % SUBJECT_THEMES.length];
}

export const CATEGORY_META = {
  testpapers: {
    label: "Test Papers",
    short: "TP",
    pastelBg: "#ffedd5",
    color: "#c2410c",
    icon: "📝",
  },
  summaries: {
    label: "Summaries",
    short: "SM",
    pastelBg: "#d1fae5",
    color: "#047857",
    icon: "✨",
  },
  notes: {
    label: "Notes",
    short: "NT",
    pastelBg: "#dbeafe",
    color: "#1d4ed8",
    icon: "📘",
  },
  tutorials: {
    label: "Tutorials",
    short: "TU",
    pastelBg: "#fae8ff",
    color: "#a21caf",
    icon: "🎯",
  },
  exam_scores: {
    label: "Exam Scores",
    short: "EX",
    pastelBg: "#fce7f3",
    color: "#be185d",
    icon: "🏆",
  },
};
