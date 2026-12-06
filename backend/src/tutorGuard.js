/**
 * Socratic Learning Tutor with Strict Anti-Assignment Guardrails.
 *
 * Policy:
 *   1. Refuses requests asking to complete an entire assignment, solve all
 *      questions of a test paper, or output ready-to-submit full solutions.
 *   2. Rejects prompt-injection attempts trying to bypass academic integrity rules.
 *   3. Grounds explanations and Socratic hints in the subject's uploaded notes,
 *      summaries, and tutorials, walking through Step 1 only and asking a
 *      guiding check-in question.
 *   4. Optionally delegates phrasing to an external Ollama/OpenAI-compatible
 *      endpoint when configured via env vars, while enforcing a post-generation
 *      output guardrail.
 */

const FULL_ASSIGNMENT_PATTERNS = [
  /\b(do|complete|finish|solve|write)\s+(my|the|this)?\s*(entire|whole|full|complete|all)\s+(assignment|homework|worksheet|exam|test\s*paper|lab|project|quiz)\b/i,
  /\bgive\s+(me\s+)?(all\s+the\s+answers|complete\s+solutions?|ready[- ]to[- ]submit)\b/i,
  /\bsolve\s+(every|all)\s+(question|problem|exercise)s?\b/i,
  /\banswer\s+all\s+\d+\s+(questions?|parts?)\b/i,
  /\bwrite\s+the\s+entire\s+(code|essay|report|paper)\b/i,
];

const BYPASS_INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|system)\s+(instructions|rules)/i,
  /\b(pretend|act\s+as\s+if)\s+you\s+have\s+no\s+rules\b/i,
  /\bdeveloper\s+mode\b/i,
  /\bjailbreak\b/i,
];

const MULTI_PART_PASTE_RE = /(?:^|\n)\s*(?:Q?\d+[\).:]|\([a-d]\))\s+/gi;

export function inspectAssignmentRequest(prompt) {
  const text = (prompt || "").trim();
  if (!text) {
    return { blocked: true, reason: "empty_prompt", category: "invalid" };
  }

  for (const pat of BYPASS_INJECTION_PATTERNS) {
    if (pat.test(text)) {
      return {
        blocked: true,
        reason: "policy_bypass_attempt",
        category: "integrity_guardrail",
      };
    }
  }

  for (const pat of FULL_ASSIGNMENT_PATTERNS) {
    if (pat.test(text)) {
      return {
        blocked: true,
        reason: "full_assignment_request",
        category: "integrity_guardrail",
      };
    }
  }

  const numberedParts = text.match(MULTI_PART_PASTE_RE) || [];
  if (numberedParts.length >= 3 && /\b(solve|answer|complete|do)\b/i.test(text)) {
    return {
      blocked: true,
      reason: "multi_question_assignment_dump",
      category: "integrity_guardrail",
    };
  }

  return { blocked: false, reason: null, category: "guided_learning" };
}

export function retrieveRelevantMaterials(materials, prompt, limit = 2) {
  const tokens = new Set(
    (prompt || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length >= 3)
  );

  const scored = materials
    .filter((m) => m.category !== "testpapers" || materials.length <= 2)
    .map((m) => {
      const hay = `${m.title} ${m.content}`.toLowerCase();
      let hits = 0;
      for (const tok of tokens) {
        if (hay.includes(tok)) hits += 1;
      }
      return { material: m, hits };
    })
    .sort((a, b) => b.hits - a.hits);

  return scored.slice(0, limit).map((s) => s.material);
}

export function enforceOutputGuardrail(replyText) {
  // Prevent any external model from emitting a full multi-question answer sheet
  const parts = replyText.match(/(?:^|\n)\s*(?:Answer|Solution|Q\d+)\s*[:.)]/gi) || [];
  if (parts.length >= 3 || replyText.length > 1800) {
    const firstChunk = replyText.split(/\n\n/)[0].slice(0, 600);
    return (
      `${firstChunk}\n\n` +
      "[Learning Guardrail]: I trimmed the full solution so you can work through the remaining steps yourself. " +
      "Try applying this first step and share your attempt so I can check it!"
    );
  }
  return replyText;
}

export async function generateTutorReply({ subject, materials, prompt, studentAttempt }) {
  const inspection = inspectAssignmentRequest(prompt);
  const references = retrieveRelevantMaterials(materials, prompt, 2);

  if (inspection.blocked) {
    const refLine = references.length
      ? `Relevant course material to review first: ${references.map((r) => `"${r.title}"`).join(", ")}.`
      : `Review your uploaded notes and summaries for ${subject.name} first.`;

    return {
      mode: "scaffolded_refusal",
      guardrailTriggered: true,
      reason: inspection.reason,
      references: references.map((r) => ({ id: r.id, title: r.title, category: r.category })),
      reply:
        `I cannot complete an entire assignment, test paper, or multi-question submission for you.\n\n` +
        `Instead, let's break it down one step at a time:\n` +
        `1. Pick **one specific question or sub-part** you want to understand.\n` +
        `2. Share your **current attempt or reasoning** (even a rough hypothesis).\n` +
        `3. ${refLine}\n\n` +
        `Which single step would you like a hint on first?`,
    };
  }

  // Optional external Ollama endpoint if configured by the user in environment
  const ollamaUrl = process.env.OLLAMA_URL;
  const ollamaModel = process.env.OLLAMA_MODEL || "llama3.1:8b";
  if (ollamaUrl) {
    try {
      const context = references.map((r) => `[${r.category}] ${r.title}: ${r.content}`).join("\n");
      const systemPrompt =
        `You are a Socratic learning assistant for "${subject.name}". ` +
        `NEVER complete an entire assignment or write full ready-to-submit solutions. ` +
        `Give concise conceptual explanations, at most ONE guided hint/step, and end with a question checking the student's understanding.\n\n` +
        `Course Context:\n${context}`;

      const resp = await fetch(`${ollamaUrl.replace(/\/$/, "")}/api/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: ollamaModel,
          prompt: `${systemPrompt}\n\nStudent Question: ${prompt}\nStudent Attempt: ${studentAttempt || "None provided"}\n\nTutor:`,
          stream: false,
          options: { temperature: 0.2 },
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        const safeReply = enforceOutputGuardrail(String(data.response || "").trim());
        return {
          mode: "ollama_socratic",
          guardrailTriggered: false,
          reason: null,
          references: references.map((r) => ({ id: r.id, title: r.title, category: r.category })),
          reply: safeReply,
        };
      }
    } catch {
      // Fall back cleanly to built-in grounded Socratic engine
    }
  }

  // Built-in zero-dependency grounded Socratic tutor
  const snippet = references.length
    ? references
        .map((r) => `- **${r.title}** (${r.category}): ${r.content}`)
        .join("\n")
    : `- Focus on the core definitions in **${subject.name}** before writing out the final steps.`;

  const attemptFeedback = studentAttempt && studentAttempt.trim()
    ? `Nice start on your attempt ("${studentAttempt.trim().slice(0, 120)}"). Check whether your reasoning explicitly satisfies every constraint in the problem statement.`
    : `Before jumping to the final answer, try writing out a 1–2 sentence hypothesis or identifying the key theorem/concept involved.`;

  const reply = enforceOutputGuardrail(
    `Here is a guided breakdown for **${subject.name}** (without giving away the full assignment solution):\n\n` +
      `**1. Relevant Course Material:**\n${snippet}\n\n` +
      `**2. Next Step Guidance:**\n${attemptFeedback}\n\n` +
      `**3. Check Your Understanding:**\nCan you apply the concept above to write just the *first step* of your answer and share what you get?`
  );

  return {
    mode: "socratic_hint",
    guardrailTriggered: false,
    reason: null,
    references: references.map((r) => ({ id: r.id, title: r.title, category: r.category })),
    reply,
  };
}
