import { useState } from "react";
import {
  CheckCircle2,
  XCircle,
  RotateCcw,
  Loader2,
  AlertCircle,
} from "lucide-react";
import type { EvaluationResult, QuestionSet } from "../types";
import { evaluateSubmission } from "../utils/api";

const LETTERS = ["A", "B", "C", "D", "E", "F"];

interface PracticeViewProps {
  questionSet: QuestionSet;
  onGoToStudio: () => void;
}

export function PracticeView({
  questionSet,
  onGoToStudio,
}: PracticeViewProps) {
  const [mcqSelections, setMcqSelections] = useState<Record<string, number>>(
    {}
  );
  const [mcqSubmitted, setMcqSubmitted] = useState(false);

  const [codeDrafts, setCodeDrafts] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const q of questionSet.codingQuestions) {
      initial[q.id] = q.starterCode;
    }
    return initial;
  });

  const [shortDrafts, setShortDrafts] = useState<Record<string, string>>({});
  const [evaluations, setEvaluations] = useState<
    Record<string, EvaluationResult>
  >({});
  const [evaluatingId, setEvaluatingId] = useState<string | null>(null);
  const [evalErrors, setEvalErrors] = useState<Record<string, string>>({});

  const mcqAnsweredCount = Object.keys(mcqSelections).length;
  const mcqCorrectCount = questionSet.mcqs.filter(
    (q) => mcqSelections[q.id] === q.correctIndex
  ).length;
  const mcqPercent =
    questionSet.mcqs.length > 0
      ? Math.round((mcqCorrectCount / questionSet.mcqs.length) * 100)
      : 0;

  const handleResetPractice = () => {
    setMcqSelections({});
    setMcqSubmitted(false);
    const resetCodes: Record<string, string> = {};
    for (const q of questionSet.codingQuestions) {
      resetCodes[q.id] = q.starterCode;
    }
    setCodeDrafts(resetCodes);
    setShortDrafts({});
    setEvaluations({});
    setEvalErrors({});
  };

  const handleEvaluateCoding = async (id: string) => {
    const q = questionSet.codingQuestions.find((item) => item.id === id);
    if (!q) return;
    const answer = (codeDrafts[id] ?? "").trim();
    if (!answer) {
      setEvalErrors((prev) => ({
        ...prev,
        [id]: "Write your solution before evaluating.",
      }));
      return;
    }

    setEvaluatingId(id);
    setEvalErrors((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });

    try {
      const result = await evaluateSubmission({
        questionType: "coding",
        questionPrompt: `${q.title}\n\n${q.prompt}\n\nConstraints:\n${q.constraints.join("\n")}`,
        referenceAnswer: `${q.solutionCode}\n\nApproach: ${q.solutionExplanation}\nTime: ${q.timeComplexity}, Space: ${q.spaceComplexity}`,
        userAnswer: answer,
        maxScore: 10,
        language: q.language,
      });
      setEvaluations((prev) => ({ ...prev, [id]: result }));
    } catch (err) {
      setEvalErrors((prev) => ({
        ...prev,
        [id]: err instanceof Error ? err.message : "Evaluation failed.",
      }));
    } finally {
      setEvaluatingId(null);
    }
  };

  const handleEvaluateShort = async (id: string) => {
    const q = questionSet.shortAnswerQuestions.find((item) => item.id === id);
    if (!q) return;
    const answer = (shortDrafts[id] ?? "").trim();
    if (!answer) {
      setEvalErrors((prev) => ({
        ...prev,
        [id]: "Enter your written response before evaluating.",
      }));
      return;
    }

    setEvaluatingId(id);
    setEvalErrors((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });

    try {
      const result = await evaluateSubmission({
        questionType: "shortAnswer",
        questionPrompt: q.question,
        referenceAnswer: q.modelAnswer,
        rubricPoints: q.keyPoints,
        userAnswer: answer,
        maxScore: q.suggestedPoints || 5,
      });
      setEvaluations((prev) => ({ ...prev, [id]: result }));
    } catch (err) {
      setEvalErrors((prev) => ({
        ...prev,
        [id]: err instanceof Error ? err.message : "Evaluation failed.",
      }));
    } finally {
      setEvaluatingId(null);
    }
  };

  let runningIndex = 1;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="text-xs text-slate-500 mb-1">
            Interactive Practice Session · {questionSet.config.difficulty}
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-950">
            {questionSet.title}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 max-w-[68ch]">
            Select answers for multiple-choice questions and submit written or
            code responses for rubric-based grading.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleResetPractice}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Attempt</span>
          </button>
          <button
            type="button"
            onClick={onGoToStudio}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Back to Studio
          </button>
        </div>
      </div>

      {/* Section 1: MCQs */}
      {questionSet.mcqs.length > 0 && (
        <section className="pt-7">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="font-display text-lg font-semibold text-slate-950">
              Part 1. Multiple-Choice Questions
            </h2>
            <div className="text-xs font-mono text-slate-600 tabular-nums">
              {mcqSubmitted
                ? `Score: ${mcqCorrectCount} / ${questionSet.mcqs.length} (${mcqPercent}%)`
                : `Answered: ${mcqAnsweredCount} / ${questionSet.mcqs.length}`}
            </div>
          </div>

          <div className="divide-y divide-slate-200">
            {questionSet.mcqs.map((q) => {
              const idxNumber = runningIndex++;
              const chosen = mcqSelections[q.id];
              return (
                <div key={q.id} className="py-6 first:pt-2">
                  <div className="text-xs text-slate-500 mb-2">
                    <span className="font-mono font-semibold text-slate-900 tabular-nums mr-2">
                      {String(idxNumber).padStart(2, "0")}.
                    </span>
                    {q.difficulty} · {q.subtopic}
                  </div>
                  <p className="text-base font-medium text-slate-950 leading-relaxed max-w-[74ch]">
                    {q.question}
                  </p>

                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.options.map((opt, optIdx) => {
                      const isChosen = chosen === optIdx;
                      const isCorrect = optIdx === q.correctIndex;

                      let styles =
                        "border-slate-200 bg-white hover:border-slate-300 text-slate-800";
                      if (mcqSubmitted) {
                        if (isCorrect) {
                          styles =
                            "border-emerald-300 bg-emerald-50/70 text-slate-950";
                        } else if (isChosen && !isCorrect) {
                          styles = "border-red-300 bg-red-50/70 text-slate-950";
                        } else {
                          styles = "border-slate-200 bg-slate-50/40 text-slate-500";
                        }
                      } else if (isChosen) {
                        styles = "border-sky-600 bg-sky-50/70 text-slate-950";
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={mcqSubmitted}
                          onClick={() =>
                            setMcqSelections((prev) => ({
                              ...prev,
                              [q.id]: optIdx,
                            }))
                          }
                          className={`w-full text-left px-3.5 py-3 rounded-lg border transition-colors flex items-start gap-3 ${
                            mcqSubmitted ? "cursor-default" : "cursor-pointer"
                          } ${styles}`}
                        >
                          <span className="font-mono text-xs font-semibold text-slate-500 mt-0.5 shrink-0">
                            {LETTERS[optIdx]}.
                          </span>
                          <span className="text-sm leading-relaxed flex-1">
                            {opt}
                          </span>
                          {mcqSubmitted && isCorrect && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 shrink-0 mt-0.5">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Correct</span>
                            </span>
                          )}
                          {mcqSubmitted && isChosen && !isCorrect && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700 shrink-0 mt-0.5">
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Your pick</span>
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {mcqSubmitted && (
                    <p className="mt-3 text-sm text-slate-600 leading-relaxed max-w-[74ch]">
                      <span className="font-medium text-slate-900">
                        Explanation:{" "}
                      </span>
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-4 pb-2 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100">
            {!mcqSubmitted ? (
              <button
                type="button"
                onClick={() => setMcqSubmitted(true)}
                disabled={mcqAnsweredCount === 0}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 disabled:text-slate-500 rounded-lg transition-colors cursor-pointer"
              >
                Check Multiple-Choice Answers
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-4">
                <div className="text-sm font-medium text-slate-900 tabular-nums">
                  Multiple-Choice Result: {mcqCorrectCount} of{" "}
                  {questionSet.mcqs.length} correct ({mcqPercent}%)
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMcqSelections({});
                    setMcqSubmitted(false);
                  }}
                  className="text-xs font-medium text-sky-700 hover:text-sky-900 underline underline-offset-2 cursor-pointer"
                >
                  Retry MCQs
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Section 2: Coding Questions */}
      {questionSet.codingQuestions.length > 0 && (
        <section className="pt-9 mt-6 border-t border-slate-200">
          <h2 className="font-display text-lg font-semibold text-slate-950 mb-4">
            Part {questionSet.mcqs.length > 0 ? "2" : "1"}. Coding Challenges
          </h2>

          <div className="divide-y divide-slate-200">
            {questionSet.codingQuestions.map((q) => {
              const idxNumber = runningIndex++;
              const evaluation = evaluations[q.id];
              const isGrading = evaluatingId === q.id;
              const errorMsg = evalErrors[q.id];

              return (
                <div key={q.id} className="py-6 first:pt-2 space-y-4">
                  <div>
                    <div className="text-xs text-slate-500 mb-1.5">
                      <span className="font-mono font-semibold text-slate-900 tabular-nums mr-2">
                        {String(idxNumber).padStart(2, "0")}.
                      </span>
                      {q.language} · {q.difficulty} · 10 pts
                    </div>
                    <h3 className="font-display text-base font-semibold text-slate-950">
                      {q.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-slate-700 leading-relaxed max-w-[74ch] whitespace-pre-line">
                      {q.prompt}
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor={`code-${q.id}`}
                        className="text-xs font-medium text-slate-700"
                      >
                        Your {q.language} solution
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setCodeDrafts((prev) => ({
                            ...prev,
                            [q.id]: q.starterCode,
                          }))
                        }
                        className="text-xs text-slate-500 hover:text-slate-900 underline underline-offset-2 cursor-pointer"
                      >
                        Reset to starter
                      </button>
                    </div>
                    <textarea
                      id={`code-${q.id}`}
                      rows={9}
                      spellCheck={false}
                      value={codeDrafts[q.id] ?? q.starterCode}
                      onChange={(e) =>
                        setCodeDrafts((prev) => ({
                          ...prev,
                          [q.id]: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-slate-950 text-slate-100 p-4 font-mono text-xs leading-relaxed focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 resize-y"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleEvaluateCoding(q.id)}
                      disabled={isGrading}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 rounded-lg transition-colors cursor-pointer"
                    >
                      {isGrading ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Evaluating code…</span>
                        </>
                      ) : (
                        <span>Evaluate Code</span>
                      )}
                    </button>
                    {errorMsg && (
                      <span className="inline-flex items-center gap-1.5 text-xs text-red-700">
                        <AlertCircle className="w-3.5 h-3.5" />
                        <span>{errorMsg}</span>
                      </span>
                    )}
                  </div>

                  {evaluation && <EvaluationFeedback result={evaluation} />}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Section 3: Short-Answer Questions */}
      {questionSet.shortAnswerQuestions.length > 0 && (
        <section className="pt-9 mt-6 border-t border-slate-200">
          <h2 className="font-display text-lg font-semibold text-slate-950 mb-4">
            Part{" "}
            {1 +
              (questionSet.mcqs.length > 0 ? 1 : 0) +
              (questionSet.codingQuestions.length > 0 ? 1 : 0)}
            . Short-Answer Questions
          </h2>

          <div className="divide-y divide-slate-200">
            {questionSet.shortAnswerQuestions.map((q) => {
              const idxNumber = runningIndex++;
              const evaluation = evaluations[q.id];
              const isGrading = evaluatingId === q.id;
              const errorMsg = evalErrors[q.id];

              return (
                <div key={q.id} className="py-6 first:pt-2 space-y-4">
                  <div>
                    <div className="text-xs text-slate-500 mb-1.5">
                      <span className="font-mono font-semibold text-slate-900 tabular-nums mr-2">
                        {String(idxNumber).padStart(2, "0")}.
                      </span>
                      {q.difficulty} · {q.suggestedPoints} pts · {q.subtopic}
                    </div>
                    <p className="text-base font-medium text-slate-950 leading-relaxed max-w-[74ch]">
                      {q.question}
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor={`sa-${q.id}`}
                      className="text-xs font-medium text-slate-700 block mb-1.5"
                    >
                      Your written response
                    </label>
                    <textarea
                      id={`sa-${q.id}`}
                      rows={4}
                      value={shortDrafts[q.id] ?? ""}
                      onChange={(e) =>
                        setShortDrafts((prev) => ({
                          ...prev,
                          [q.id]: e.target.value,
                        }))
                      }
                      placeholder="Write a clear, concise explanation covering the key concepts..."
                      className="w-full rounded-lg border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/15 resize-y"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleEvaluateShort(q.id)}
                      disabled={isGrading}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 rounded-lg transition-colors cursor-pointer"
                    >
                      {isGrading ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Grading response…</span>
                        </>
                      ) : (
                        <span>Evaluate Answer</span>
                      )}
                    </button>
                    {errorMsg && (
                      <span className="inline-flex items-center gap-1.5 text-xs text-red-700">
                        <AlertCircle className="w-3.5 h-3.5" />
                        <span>{errorMsg}</span>
                      </span>
                    )}
                  </div>

                  {evaluation && <EvaluationFeedback result={evaluation} />}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

function EvaluationFeedback({ result }: { result: EvaluationResult }) {
  const isStrong = result.verdict === "Strong";
  const isPartial = result.verdict === "Partial";

  const statusTone = isStrong
    ? "text-emerald-800"
    : isPartial
      ? "text-amber-800"
      : "text-red-800";

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-slate-200">
        <span className={`text-sm font-semibold ${statusTone}`}>
          {result.verdict}
        </span>
        <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
          {result.score} / {result.maxScore} pts
        </span>
      </div>

      <p className="text-sm text-slate-700 leading-relaxed">{result.feedback}</p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
        {result.strengths.length > 0 && (
          <div>
            <div className="text-xs font-semibold text-emerald-800 mb-1">
              What you got right
            </div>
            <ul className="space-y-1 text-xs text-slate-700 list-disc list-inside">
              {result.strengths.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        {result.improvements.length > 0 && (
          <div>
            <div className="text-xs font-semibold text-amber-800 mb-1">
              Points to strengthen
            </div>
            <ul className="space-y-1 text-xs text-slate-700 list-disc list-inside">
              {result.improvements.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
