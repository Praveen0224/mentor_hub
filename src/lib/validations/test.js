export const TEST_CATEGORIES = [
  "UI/UX Design",
  "Web Development",
  "Python",
  "Full Stack Development",
  "Project Development",
  "Other",
];

export const QUESTION_TYPES = [
  { value: "mcq", label: "Multiple Choice" },
  { value: "true_false", label: "True / False" },
  { value: "short_answer", label: "Short Answer / Code Output" },
];

export function validateTestInput(payload) {
  const errors = [];

  const title = typeof payload?.title === "string" ? payload.title.trim() : "";
  const category = TEST_CATEGORIES.includes(payload?.category)
    ? payload.category
    : "Other";
  const description =
    typeof payload?.description === "string" ? payload.description.trim() : "";
  const timeLimitMinutes = Number(payload?.time_limit_minutes ?? 15);
  const passingPercentage = Number(payload?.passing_percentage ?? 60);
  const allowRetake = Boolean(payload?.allow_retake);
  const status = ["draft", "published", "archived"].includes(payload?.status)
    ? payload.status
    : "draft";

  if (title.length < 2) {
    errors.push("Test title must be at least 2 characters.");
  }
  if (!Number.isInteger(timeLimitMinutes) || timeLimitMinutes < 0 || timeLimitMinutes > 240) {
    errors.push("Time limit must be between 0 and 240 minutes.");
  }
  if (!Number.isInteger(passingPercentage) || passingPercentage < 0 || passingPercentage > 100) {
    errors.push("Passing percentage must be between 0 and 100.");
  }

  const rawQuestions = Array.isArray(payload?.questions) ? payload.questions : [];
  if (rawQuestions.length === 0) {
    errors.push("Add at least one question.");
  }

  const normalizedQuestions = [];
  rawQuestions.forEach((q, idx) => {
    const qType = ["mcq", "true_false", "short_answer"].includes(q?.type)
      ? q.type
      : "mcq";
    const prompt = typeof q?.prompt === "string" ? q.prompt.trim() : "";
    const points = Math.max(1, Number(q?.points || 1));
    const explanation =
      typeof q?.explanation === "string" ? q.explanation.trim() : "";
    const correctAnswer =
      typeof q?.correct_answer === "string" ? q.correct_answer.trim() : "";

    if (prompt.length < 2) {
      errors.push(`Question ${idx + 1} needs a prompt.`);
    }

    let options = [];
    if (qType === "mcq") {
      options = Array.isArray(q?.options)
        ? q.options.map((o) => String(o || "").trim()).filter(Boolean)
        : [];
      if (options.length < 2) {
        errors.push(`Question ${idx + 1} needs at least 2 options.`);
      }
      if (!correctAnswer || !options.includes(correctAnswer)) {
        errors.push(`Question ${idx + 1} must select a valid correct option.`);
      }
    } else if (qType === "true_false") {
      options = ["True", "False"];
      if (!["True", "False"].includes(correctAnswer)) {
        errors.push(`Question ${idx + 1} must select True or False.`);
      }
    } else {
      if (!correctAnswer) {
        errors.push(`Question ${idx + 1} needs an expected short answer.`);
      }
    }

    normalizedQuestions.push({
      id: typeof q?.id === "string" && q.id ? q.id : `q_${idx + 1}`,
      type: qType,
      prompt,
      options,
      correct_answer: correctAnswer,
      explanation,
      points,
    });
  });

  return {
    valid: errors.length === 0,
    errors,
    data: {
      title,
      category,
      description: description || null,
      time_limit_minutes: timeLimitMinutes,
      passing_percentage: passingPercentage,
      allow_retake: allowRetake,
      status,
      questions: normalizedQuestions,
    },
  };
}

/**
 * Strips answer keys and explanations before sending a test to a student.
 */
export function sanitizeTestForStudent(test) {
  return {
    ...test,
    questions: (test.questions || []).map((q) => ({
      id: q.id,
      type: q.type,
      prompt: q.prompt,
      options: q.options || [],
      points: q.points || 1,
    })),
  };
}

/**
 * Grades a student's submitted answers map on the server.
 */
export function gradeTestSubmission(questions, answersMap, passingPercentage) {
  let score = 0;
  let maxScore = 0;

  const breakdown = (questions || []).map((q) => {
    const pts = Number(q.points || 1);
    maxScore += pts;
    const studentAnswer =
      typeof answersMap?.[q.id] === "string" ? answersMap[q.id].trim() : "";

    const isCorrect =
      q.type === "short_answer"
        ? studentAnswer.toLowerCase() === String(q.correct_answer || "").trim().toLowerCase()
        : studentAnswer === String(q.correct_answer || "").trim();

    if (isCorrect) {
      score += pts;
    }

    return {
      question_id: q.id,
      prompt: q.prompt,
      type: q.type,
      points: pts,
      earned: isCorrect ? pts : 0,
      is_correct: isCorrect,
      student_answer: studentAnswer,
      correct_answer: q.correct_answer,
      explanation: q.explanation || "",
    };
  });

  const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
  const passed = percentage >= Number(passingPercentage ?? 60);

  return { score, maxScore, percentage, passed, breakdown };
}
