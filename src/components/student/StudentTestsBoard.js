"use client";

import { useState, useEffect, useCallback } from "react";
import {
  HelpCircle,
  Clock,
  Play,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Award,
  AlertCircle,
  ArrowLeft,
} from "lucide-react";
import EmptyState from "@/components/dashboard/EmptyState";

function formatTimer(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function StudentTestsBoard({ initialTests, initialAttempts }) {
  const [tests] = useState(initialTests || []);
  const [attempts, setAttempts] = useState(initialAttempts || []);

  // Active quiz state
  const [activeTest, setActiveTest] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Result state after submission
  const [resultView, setResultView] = useState(null); // { test, attempt, breakdown }

  const handleSubmitTest = useCallback(async () => {
    if (!activeTest || submitting) return;
    setSubmitting(true);
    setError("");

    try {
      const res = await fetch(`/api/tests/${activeTest.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers,
          time_taken_seconds: elapsedSeconds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to submit quiz.");
        setSubmitting(false);
        return;
      }

      setAttempts((prev) => [data.attempt, ...prev]);
      setResultView({
        test: activeTest,
        attempt: data.attempt,
        breakdown: data.breakdown || [],
      });
      setActiveTest(null);
      setSecondsLeft(null);
    } catch (err) {
      setError(err.message || "Network error while submitting quiz.");
    } finally {
      setSubmitting(false);
    }
  }, [activeTest, answers, elapsedSeconds, submitting]);

  // Countdown + elapsed timer for active quizzes
  useEffect(() => {
    if (!activeTest) return;
    if (secondsLeft !== null && secondsLeft <= 0) {
      const timer = setTimeout(() => {
        void handleSubmitTest();
      }, 0);
      return () => clearTimeout(timer);
    }
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      setSecondsLeft((prev) => (prev !== null && prev > 0 ? prev - 1 : prev));
    }, 1000);
    return () => clearInterval(interval);
  }, [activeTest, secondsLeft, handleSubmitTest]);

  function startQuiz(test) {
    setError("");
    setResultView(null);
    setActiveTest(test);
    setCurrentIndex(0);
    setAnswers({});
    setElapsedSeconds(0);
    setSecondsLeft(
      test.time_limit_minutes > 0 ? test.time_limit_minutes * 60 : null
    );
  }

  function selectAnswer(questionId, value) {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  }

  // 1. Results Review Screen
  if (resultView) {
    const { test, attempt, breakdown } = resultView;
    return (
      <div className="d-flex flex-column gap-4">
        <div className="d-flex justify-content-between align-items-center">
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1"
            onClick={() => setResultView(null)}
          >
            <ArrowLeft size={15} />
            <span>Back to Quizzes</span>
          </button>
        </div>

        <div className="mh-card p-4 text-center">
          <div className="mb-2">
            {attempt.passed ? (
              <Award size={44} className="text-success" />
            ) : (
              <AlertCircle size={44} className="text-warning" />
            )}
          </div>
          <h2 className="h5 fw-bold mb-1">{test.title} — Completed</h2>
          <div className="display-6 fw-bold my-2">
            {attempt.score} / {attempt.max_score}{" "}
            <span className="fs-5 text-secondary">({attempt.percentage}%)</span>
          </div>
          <span
            className={`badge ${
              attempt.passed ? "bg-success" : "bg-danger"
            } px-3 py-2`}
          >
            {attempt.passed
              ? `Passed (Required ${test.passing_percentage}%)`
              : `Not Passed (Required ${test.passing_percentage}%)`}
          </span>
          <div className="text-muted small mt-2">
            Time taken: {Math.floor((attempt.time_taken_seconds || 0) / 60)}m{" "}
            {(attempt.time_taken_seconds || 0) % 60}s
          </div>
        </div>

        <div className="d-flex flex-column gap-3">
          <h3 className="h6 fw-bold mb-0">Answer Breakdown</h3>
          {breakdown.map((item, idx) => (
            <div
              key={item.question_id}
              className={`mh-card p-3 border-start border-4 ${
                item.is_correct ? "border-success" : "border-danger"
              }`}
            >
              <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                <div className="fw-semibold small">
                  {idx + 1}. {item.prompt}
                </div>
                <span
                  className={`badge ${
                    item.is_correct ? "bg-success" : "bg-danger"
                  }`}
                >
                  {item.earned}/{item.points} pts
                </span>
              </div>
              <div className="small d-flex flex-column gap-1">
                <div>
                  <span className="text-muted">Your answer: </span>
                  <span
                    className={
                      item.is_correct
                        ? "text-success fw-medium"
                        : "text-danger fw-medium"
                    }
                  >
                    {item.student_answer || "No answer"}
                  </span>
                </div>
                {!item.is_correct && (
                  <div>
                    <span className="text-muted">Correct answer: </span>
                    <span className="text-success fw-medium">
                      {item.correct_answer}
                    </span>
                  </div>
                )}
                {item.explanation && (
                  <div className="text-secondary mt-1 p-2 rounded bg-light">
                    {item.explanation}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 2. Interactive Quiz Runner Screen
  if (activeTest) {
    const questions = activeTest.questions || [];
    const currentQ = questions[currentIndex];
    const answeredCount = questions.filter(
      (q) => typeof answers[q.id] === "string" && answers[q.id].trim() !== ""
    ).length;
    const progressPct =
      questions.length > 0
        ? Math.round((answeredCount / questions.length) * 100)
        : 0;

    return (
      <div className="d-flex flex-column gap-4">
        <div className="mh-card p-3 d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div>
            <h1 className="h5 fw-bold mb-0">{activeTest.title}</h1>
            <span className="text-muted small">
              Question {currentIndex + 1} of {questions.length} &bull;{" "}
              {answeredCount} answered
            </span>
          </div>

          <div className="d-flex align-items-center gap-3">
            {secondsLeft !== null && (
              <div
                className={`badge fs-6 px-3 py-2 ${
                  secondsLeft <= 60 ? "bg-danger" : "bg-primary"
                }`}
              >
                <Clock size={15} className="me-1" />
                {formatTimer(secondsLeft)}
              </div>
            )}
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              onClick={() => {
                if (confirm("Exit this quiz? Your progress will not be saved.")) {
                  setActiveTest(null);
                  setSecondsLeft(null);
                }
              }}
            >
              Exit
            </button>
          </div>
        </div>

        {error && (
          <div className="alert alert-danger py-2 small mb-0">{error}</div>
        )}

        {/* Progress Bar */}
        <div className="progress" style={{ height: 8 }}>
          <div
            className="progress-bar bg-primary"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Question Navigator Pills */}
        <div className="d-flex flex-wrap gap-2">
          {questions.map((q, idx) => {
            const isAnswered =
              typeof answers[q.id] === "string" && answers[q.id].trim() !== "";
            const isCurrent = idx === currentIndex;
            return (
              <button
                key={q.id}
                type="button"
                className={`btn btn-sm ${
                  isCurrent
                    ? "btn-primary"
                    : isAnswered
                      ? "btn-success"
                      : "btn-outline-secondary"
                }`}
                style={{ minWidth: 38 }}
                onClick={() => setCurrentIndex(idx)}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        {/* Active Question Card */}
        {currentQ && (
          <div className="mh-card p-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="mh-badge mh-badge-primary">
                {currentQ.type === "mcq"
                  ? "Multiple Choice"
                  : currentQ.type === "true_false"
                    ? "True / False"
                    : "Short Answer"}
              </span>
              <span className="text-muted small">
                {currentQ.points || 1} point{(currentQ.points || 1) > 1 ? "s" : ""}
              </span>
            </div>

            <h2 className="h6 fw-bold mb-4">{currentQ.prompt}</h2>

            {(currentQ.type === "mcq" || currentQ.type === "true_false") && (
              <div className="d-flex flex-column gap-2">
                {(currentQ.options || []).map((option, optIdx) => {
                  const selected = answers[currentQ.id] === option;
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      className={`text-start p-3 rounded-3 border d-flex align-items-center gap-3 ${
                        selected
                          ? "border-primary bg-primary bg-opacity-10 fw-semibold"
                          : "bg-white border-secondary-subtle"
                      }`}
                      onClick={() => selectAnswer(currentQ.id, option)}
                    >
                      <span
                        className={`rounded-circle border d-inline-flex align-items-center justify-content-center ${
                          selected
                            ? "bg-primary text-white border-primary"
                            : "border-secondary"
                        }`}
                        style={{ width: 24, height: 24, flexShrink: 0, fontSize: "0.75rem" }}
                      >
                        {String.fromCharCode(65 + optIdx)}
                      </span>
                      <span className="small">{option}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {currentQ.type === "short_answer" && (
              <div>
                <label className="form-label small fw-medium">Your Answer</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Type your answer here..."
                  value={answers[currentQ.id] || ""}
                  onChange={(e) => selectAnswer(currentQ.id, e.target.value)}
                />
              </div>
            )}

            <div className="d-flex justify-content-between align-items-center mt-4 pt-3 border-top">
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              >
                <ChevronLeft size={15} />
                <span>Previous</span>
              </button>

              {currentIndex < questions.length - 1 ? (
                <button
                  type="button"
                  className="btn btn-sm btn-primary d-inline-flex align-items-center gap-1"
                  onClick={() =>
                    setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))
                  }
                >
                  <span>Next</span>
                  <ChevronRight size={15} />
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-sm btn-success px-4"
                  disabled={submitting}
                  onClick={handleSubmitTest}
                >
                  {submitting ? "Submitting..." : "Submit Quiz"}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // 3. Quizzes List Screen
  return (
    <div className="d-flex flex-column gap-4">
      <div>
        <h1 className="h4 fw-bold mb-1">Quizzes &amp; Online Tests</h1>
        <p className="text-secondary small mb-0">
          Take interactive quizzes, test your skills, and get instant score feedback.
        </p>
      </div>

      {tests.length === 0 ? (
        <div className="mh-card p-4">
          <EmptyState
            icon={HelpCircle}
            title="No quizzes published yet"
            description="Your mentor has not published any quizzes yet. Check back soon!"
          />
        </div>
      ) : (
        <div className="row g-3">
          {tests.map((test) => {
            const myAttempts = attempts.filter((a) => a.test_id === test.id);
            const latest = myAttempts[0] || null;
            const canTake = !latest || test.allow_retake;

            return (
              <div key={test.id} className="col-lg-6">
                <div className="mh-card p-4 h-100 d-flex flex-column">
                  <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                    <div>
                      <span className="mh-badge mh-badge-primary mb-1">
                        {test.category}
                      </span>
                      <h2 className="h6 fw-bold mb-1">{test.title}</h2>
                    </div>
                    {latest ? (
                      <span
                        className={`badge ${
                          latest.passed ? "bg-success" : "bg-warning text-dark"
                        }`}
                      >
                        {latest.passed ? (
                          <CheckCircle2 size={12} className="me-1" />
                        ) : (
                          <XCircle size={12} className="me-1" />
                        )}
                        {latest.percentage}%
                      </span>
                    ) : (
                      <span className="badge bg-light text-dark border">
                        Not Started
                      </span>
                    )}
                  </div>

                  {test.description && (
                    <p className="text-secondary small mb-3">{test.description}</p>
                  )}

                  <div className="d-flex flex-wrap gap-3 text-muted small mb-3">
                    <span>{test.questions?.length || 0} questions</span>
                    <span>
                      <Clock size={13} className="me-1" />
                      {test.time_limit_minutes > 0
                        ? `${test.time_limit_minutes} min`
                        : "Untimed"}
                    </span>
                    <span>Pass: {test.passing_percentage}%</span>
                  </div>

                  <div className="mt-auto pt-3 border-top d-flex justify-content-between align-items-center">
                    {latest && (
                      <span className="small text-muted">
                        Last score: {latest.score}/{latest.max_score}
                      </span>
                    )}
                    {canTake ? (
                      <button
                        type="button"
                        className="btn btn-sm btn-mh-primary d-inline-flex align-items-center gap-1 ms-auto"
                        onClick={() => startQuiz(test)}
                      >
                        {latest ? <RotateCcw size={14} /> : <Play size={14} />}
                        <span>{latest ? "Retake Quiz" : "Start Quiz"}</span>
                      </button>
                    ) : (
                      <span className="badge bg-secondary ms-auto">
                        Completed
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
