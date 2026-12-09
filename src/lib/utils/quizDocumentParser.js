/**
 * Parses extracted PDF / DOCX / TXT text into structured MentorHub quiz questions.
 * Supports:
 *  1) Structured Q&A blocks (numbered questions, A/B/C/D options, Answer:/Ans:, Explanation:)
 *  2) Plain study notes / paragraphs fallback (auto-generates MCQ & True/False questions)
 */

function makeId(index) {
  return `q_imp_${Date.now()}_${index + 1}`;
}

function parseStructuredBlocks(text) {
  const lines = text
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const questions = [];
  let current = null;

  const questionStartRe = /^(?:Q\s*\d+|\d+)\s*[.):\-]\s*(.+)$/i;
  const optionRe = /^\(?([A-Da-d])\s*[.):\-]\s*(.+)$/;
  const answerRe = /^(?:Answer|Ans|Correct(?:\s*Answer)?)\s*[:\-]\s*(.+)$/i;
  const explanationRe = /^(?:Explanation|Exp|Note)\s*[:\-]\s*(.+)$/i;

  function pushCurrent() {
    if (!current || !current.prompt) return;

    const cleanOptions = current.options.filter(Boolean);

    // True / False detection
    if (
      cleanOptions.length === 2 &&
      cleanOptions.some((o) => o.toLowerCase() === "true") &&
      cleanOptions.some((o) => o.toLowerCase() === "false")
    ) {
      const ansLower = (current.rawAnswer || "").toLowerCase();
      questions.push({
        id: makeId(questions.length),
        type: "true_false",
        prompt: current.prompt,
        options: ["True", "False"],
        correct_answer: ansLower.includes("false") ? "False" : "True",
        explanation: current.explanation || "",
        points: 1,
      });
      return;
    }

    // Multiple Choice detection
    if (cleanOptions.length >= 2) {
      let correctAnswer = "";
      const rawAns = (current.rawAnswer || "").trim();

      // Match letter A/B/C/D
      const letterMatch = rawAns.match(/^([A-Da-d])\b/);
      if (letterMatch) {
        const idx = letterMatch[1].toUpperCase().charCodeAt(0) - 65;
        if (cleanOptions[idx]) {
          correctAnswer = cleanOptions[idx];
        }
      }

      // Or match option text directly
      if (!correctAnswer && rawAns) {
        const matched = cleanOptions.find(
          (o) => o.toLowerCase() === rawAns.toLowerCase()
        );
        if (matched) correctAnswer = matched;
      }

      // Default to first option if no answer key was provided in document
      if (!correctAnswer) {
        correctAnswer = cleanOptions[0];
      }

      questions.push({
        id: makeId(questions.length),
        type: "mcq",
        prompt: current.prompt,
        options: cleanOptions.slice(0, 4),
        correct_answer: correctAnswer,
        explanation: current.explanation || "",
        points: 1,
      });
      return;
    }

    // True/False without explicit options
    if (
      current.rawAnswer &&
      ["true", "false"].includes(current.rawAnswer.toLowerCase())
    ) {
      questions.push({
        id: makeId(questions.length),
        type: "true_false",
        prompt: current.prompt,
        options: ["True", "False"],
        correct_answer:
          current.rawAnswer.toLowerCase() === "false" ? "False" : "True",
        explanation: current.explanation || "",
        points: 1,
      });
      return;
    }

    // Short answer fallback when an answer is present
    if (current.rawAnswer) {
      questions.push({
        id: makeId(questions.length),
        type: "short_answer",
        prompt: current.prompt,
        options: [],
        correct_answer: current.rawAnswer,
        explanation: current.explanation || "",
        points: 1,
      });
    }
  }

  for (const line of lines) {
    const qMatch = line.match(questionStartRe);
    if (qMatch) {
      pushCurrent();
      current = {
        prompt: qMatch[1].trim(),
        options: [],
        rawAnswer: "",
        explanation: "",
      };
      continue;
    }

    if (!current) continue;

    const optMatch = line.match(optionRe);
    if (optMatch) {
      current.options.push(optMatch[2].trim());
      continue;
    }

    const ansMatch = line.match(answerRe);
    if (ansMatch) {
      current.rawAnswer = ansMatch[1].trim();
      continue;
    }

    const expMatch = line.match(explanationRe);
    if (expMatch) {
      current.explanation = expMatch[1].trim();
      continue;
    }

    // Continuation of prompt if no options parsed yet
    if (current.options.length === 0 && !current.rawAnswer) {
      current.prompt = `${current.prompt} ${line}`.trim();
    }
  }

  pushCurrent();
  return questions;
}

const STOP_WORDS = new Set([
  "about", "above", "after", "again", "against", "because", "before", "being",
  "below", "between", "could", "should", "would", "there", "their", "these",
  "those", "through", "under", "until", "where", "which", "while", "other",
  "using", "every", "first", "second", "third", "where", "within", "without",
]);

function generateFromStudyNotes(text, maxQuestions = 10) {
  const sentences = text
    .replace(/\r\n/g, " ")
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 35 && s.length <= 240);

  if (sentences.length === 0) return [];

  // Collect candidate keywords across document for distractors
  const keywordPool = [];
  for (const s of sentences) {
    const words = s
      .replace(/[^a-zA-Z0-9\s-]/g, "")
      .split(/\s+/)
      .filter((w) => w.length >= 5 && !STOP_WORDS.has(w.toLowerCase()));
    for (const w of words) {
      if (!keywordPool.some((k) => k.toLowerCase() === w.toLowerCase())) {
        keywordPool.push(w);
      }
    }
  }

  const questions = [];
  for (let i = 0; i < sentences.length && questions.length < maxQuestions; i++) {
    const sentence = sentences[i];
    const words = sentence
      .replace(/[^a-zA-Z0-9\s-]/g, "")
      .split(/\s+/)
      .filter((w) => w.length >= 5 && !STOP_WORDS.has(w.toLowerCase()));

    if (words.length >= 1 && keywordPool.length >= 4) {
      // Pick a prominent keyword near the middle/end as the blank target
      const targetWord = words[Math.floor(words.length / 2)];
      const blankRe = new RegExp(`\\b${targetWord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`);
      const promptWithBlank = sentence.replace(blankRe, "______");

      if (promptWithBlank !== sentence) {
        const distractors = keywordPool
          .filter((k) => k.toLowerCase() !== targetWord.toLowerCase())
          .slice(0, 12);

        // Deterministic pick of 3 distractors
        const picked = [];
        for (let d = 0; d < distractors.length && picked.length < 3; d++) {
          const cand = distractors[(i + d * 2) % distractors.length];
          if (!picked.includes(cand)) picked.push(cand);
        }

        if (picked.length >= 2) {
          const options = [...picked, targetWord];
          // Rotate order deterministically
          const shift = i % options.length;
          const rotated = [
            ...options.slice(shift),
            ...options.slice(0, shift),
          ];

          questions.push({
            id: makeId(questions.length),
            type: "mcq",
            prompt: `Fill in the blank: ${promptWithBlank}`,
            options: rotated,
            correct_answer: targetWord,
            explanation: `From document: "${sentence}"`,
            points: 1,
          });
          continue;
        }
      }
    }

    // Fallback: True/False statement directly from the document
    questions.push({
      id: makeId(questions.length),
      type: "true_false",
      prompt: `True or False: ${sentence}`,
      options: ["True", "False"],
      correct_answer: "True",
      explanation: "Statement extracted directly from the uploaded document.",
      points: 1,
    });
  }

  return questions;
}

export function parseDocumentToQuestions(rawText) {
  const cleaned = String(rawText || "").trim();
  if (!cleaned) return [];

  const structured = parseStructuredBlocks(cleaned);
  if (structured.length >= 1) {
    return structured.slice(0, 30);
  }

  return generateFromStudyNotes(cleaned, 10);
}
