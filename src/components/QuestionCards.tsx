import { useState } from "react";
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import type {
  CodingQuestion,
  McqQuestion,
  ShortAnswerQuestion,
} from "../types";
import {
  formatCodingAsText,
  formatMcqAsText,
  formatShortAnswerAsText,
} from "../utils/export";

const LETTERS = ["A", "B", "C", "D", "E", "F"];

function formatIndex(n: number): string {
  return String(n).padStart(2, "0");
}

interface McqCardProps {
  question: McqQuestion;
  index: number;
  globalShowAnswers: boolean;
  isRegenerating: boolean;
  onRegenerate: () => void;
}

export function McqCard({
  question,
  index,
  globalShowAnswers,
  isRegenerating,
  onRegenerate,
}: McqCardProps) {
  const [localReveal, setLocalReveal] = useState<boolean | null>(null);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  const showAnswer = localReveal ?? globalShowAnswers;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(
      formatMcqAsText(question, index, showAnswer)
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <article className="py-7 border-b border-slate-200 last:border-b-0 print-break-avoid">
      {/* Header metadata line: clean unboxed text with typographic separators */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
          <span className="font-mono font-semibold text-slate-900 tabular-nums">
            {formatIndex(index)}.
          </span>
          <span>Multiple Choice</span>
          <span aria-hidden="true">·</span>
          <span>{question.difficulty}</span>
          <span aria-hidden="true">·</span>
          <span>{question.cognitiveLevel}</span>
          {question.subtopic && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-slate-600">{question.subtopic}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 no-print">
          <button
            type="button"
            onClick={() => setLocalReveal(!showAnswer)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-950 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            {showAnswer ? (
              <>
                <EyeOff className="w-3.5 h-3.5" />
                <span>Hide Answer</span>
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5" />
                <span>Show Answer</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-950 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-700">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onRegenerate}
            disabled={isRegenerating}
            aria-label="Regenerate question"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-950 hover:bg-slate-100 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isRegenerating ? "animate-spin" : ""}`}
            />
            <span>Swap</span>
          </button>
        </div>
      </div>

      {/* Prompt */}
      <h3 className="text-base font-medium text-slate-950 leading-relaxed max-w-[74ch]">
        {question.question}
      </h3>

      {/* Options */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {question.options.map((opt, idx) => {
          const isCorrect = idx === question.correctIndex;
          const isSelected = selectedIdx === idx;
          const revealState = showAnswer || selectedIdx !== null;

          let containerClass =
            "border-slate-200 bg-white hover:border-slate-300 text-slate-800";
          let statusLabel: string | null = null;

          if (revealState && isCorrect) {
            containerClass =
              "border-emerald-300 bg-emerald-50/70 text-slate-950";
            statusLabel = "Correct";
          } else if (revealState && isSelected && !isCorrect) {
            containerClass = "border-red-300 bg-red-50/70 text-slate-950";
            statusLabel = "Incorrect";
          } else if (isSelected) {
            containerClass = "border-sky-500 bg-sky-50/60 text-slate-950";
          }

          return (
            <button
              key={idx}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`w-full text-left px-3.5 py-3 rounded-lg border transition-colors flex items-start gap-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${containerClass}`}
            >
              <span className="font-mono text-xs font-semibold text-slate-500 mt-0.5 shrink-0">
                {LETTERS[idx] ?? idx + 1}.
              </span>
              <span className="text-sm leading-relaxed flex-1">{opt}</span>
              {statusLabel === "Correct" && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 shrink-0 mt-0.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Correct</span>
                </span>
              )}
              {statusLabel === "Incorrect" && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700 shrink-0 mt-0.5">
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Incorrect</span>
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Answer & Rationale */}
      {(showAnswer || selectedIdx !== null) && (
        <div className="mt-4 pt-4 border-t border-slate-100">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-xs font-semibold text-emerald-800">
              Answer: {LETTERS[question.correctIndex] ?? question.correctIndex + 1}
            </span>
            {selectedIdx !== null && (
              <button
                type="button"
                onClick={() => setSelectedIdx(null)}
                className="text-xs text-slate-500 hover:text-slate-900 underline underline-offset-2 cursor-pointer no-print"
              >
                Reset selection
              </button>
            )}
          </div>
          <p className="text-sm text-slate-600 leading-relaxed max-w-[74ch]">
            {question.explanation}
          </p>
        </div>
      )}
    </article>
  );
}

interface CodingCardProps {
  question: CodingQuestion;
  index: number;
  globalShowAnswers: boolean;
  isRegenerating: boolean;
  onRegenerate: () => void;
}

export function CodingCard({
  question,
  index,
  globalShowAnswers,
  isRegenerating,
  onRegenerate,
}: CodingCardProps) {
  const [localReveal, setLocalReveal] = useState<boolean | null>(null);
  const [showHints, setShowHints] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const showSolution = localReveal ?? globalShowAnswers;

  const copyText = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <article className="py-7 border-b border-slate-200 last:border-b-0 print-break-avoid">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
          <span className="font-mono font-semibold text-slate-900 tabular-nums">
            {formatIndex(index)}.
          </span>
          <span>Coding Challenge</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-slate-700">{question.language}</span>
          <span aria-hidden="true">·</span>
          <span>{question.difficulty}</span>
          {question.subtopic && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-slate-600">{question.subtopic}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 no-print">
          <button
            type="button"
            onClick={() => setLocalReveal(!showSolution)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-950 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            {showSolution ? (
              <>
                <EyeOff className="w-3.5 h-3.5" />
                <span>Hide Solution</span>
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5" />
                <span>Show Solution</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() =>
              copyText("full", formatCodingAsText(question, index, showSolution))
            }
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-950 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            {copiedKey === "full" ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-700">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onRegenerate}
            disabled={isRegenerating}
            aria-label="Regenerate coding question"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-950 hover:bg-slate-100 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isRegenerating ? "animate-spin" : ""}`}
            />
            <span>Swap</span>
          </button>
        </div>
      </div>

      <h3 className="font-display text-lg font-semibold text-slate-950">
        {question.title}
      </h3>
      <p className="mt-2 text-sm text-slate-700 leading-relaxed max-w-[74ch] whitespace-pre-line">
        {question.prompt}
      </p>

      {/* Examples */}
      {question.examples.length > 0 && (
        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          {question.examples.map((ex, idx) => (
            <div
              key={idx}
              className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs space-y-1.5"
            >
              <div className="font-medium text-slate-700">
                Example {idx + 1}
              </div>
              <div className="font-mono text-slate-800 break-words">
                <span className="text-slate-500">Input: </span>
                {ex.input}
              </div>
              <div className="font-mono text-slate-800 break-words">
                <span className="text-slate-500">Output: </span>
                {ex.output}
              </div>
              {ex.explanation && (
                <p className="text-slate-600 leading-relaxed pt-0.5">
                  {ex.explanation}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Constraints */}
      {question.constraints.length > 0 && (
        <div className="mt-4">
          <div className="text-xs font-medium text-slate-700 mb-1.5">
            Constraints
          </div>
          <ul className="space-y-1 text-xs text-slate-600 font-mono list-disc list-inside">
            {question.constraints.map((c, idx) => (
              <li key={idx}>{c}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Starter Code */}
      <div className="mt-5">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs font-medium text-slate-700">
            Starter Code ({question.language})
          </span>
          <button
            type="button"
            onClick={() => copyText("starter", question.starterCode)}
            className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 cursor-pointer no-print"
          >
            {copiedKey === "starter" ? (
              <>
                <Check className="w-3 h-3 text-emerald-600" />
                <span className="text-emerald-700">Copied code</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                <span>Copy starter</span>
              </>
            )}
          </button>
        </div>
        <pre className="bg-slate-950 text-slate-100 rounded-lg p-4 text-xs font-mono leading-relaxed overflow-x-auto">
          <code>{question.starterCode}</code>
        </pre>
      </div>

      {/* Hints collapsible */}
      {question.hints.length > 0 && (
        <div className="mt-4 no-print">
          <button
            type="button"
            onClick={() => setShowHints((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700 hover:text-sky-900 cursor-pointer"
          >
            {showHints ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
            <span>
              {showHints ? "Hide hints" : `Show hints (${question.hints.length})`}
            </span>
          </button>
          {showHints && (
            <ul className="mt-2 space-y-1.5 text-sm text-slate-600 list-disc list-inside max-w-[74ch]">
              {question.hints.map((hint, idx) => (
                <li key={idx}>{hint}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Reference Solution */}
      {showSolution && (
        <div className="mt-5 pt-5 border-t border-slate-100 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-emerald-800">
              Reference Solution ({question.language})
            </span>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 font-mono">
              <span>Time: {question.timeComplexity}</span>
              <span aria-hidden="true">·</span>
              <span>Space: {question.spaceComplexity}</span>
              <button
                type="button"
                onClick={() => copyText("solution", question.solutionCode)}
                className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-950 font-sans cursor-pointer no-print"
              >
                {copiedKey === "solution" ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" />
                    <span className="text-emerald-700">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <pre className="bg-slate-900 text-slate-100 rounded-lg p-4 text-xs font-mono leading-relaxed overflow-x-auto">
            <code>{question.solutionCode}</code>
          </pre>

          <p className="text-sm text-slate-600 leading-relaxed max-w-[74ch]">
            {question.solutionExplanation}
          </p>
        </div>
      )}
    </article>
  );
}

interface ShortAnswerCardProps {
  question: ShortAnswerQuestion;
  index: number;
  globalShowAnswers: boolean;
  isRegenerating: boolean;
  onRegenerate: () => void;
}

export function ShortAnswerCard({
  question,
  index,
  globalShowAnswers,
  isRegenerating,
  onRegenerate,
}: ShortAnswerCardProps) {
  const [localReveal, setLocalReveal] = useState<boolean | null>(null);
  const [copied, setCopied] = useState(false);

  const showAnswer = localReveal ?? globalShowAnswers;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(
      formatShortAnswerAsText(question, index, showAnswer)
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <article className="py-7 border-b border-slate-200 last:border-b-0 print-break-avoid">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
          <span className="font-mono font-semibold text-slate-900 tabular-nums">
            {formatIndex(index)}.
          </span>
          <span>Short Answer</span>
          <span aria-hidden="true">·</span>
          <span>{question.difficulty}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            {question.suggestedPoints} pts
          </span>
          {question.subtopic && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-slate-600">{question.subtopic}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 no-print">
          <button
            type="button"
            onClick={() => setLocalReveal(!showAnswer)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-950 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            {showAnswer ? (
              <>
                <EyeOff className="w-3.5 h-3.5" />
                <span>Hide Answer</span>
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5" />
                <span>Show Answer</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-950 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-700">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onRegenerate}
            disabled={isRegenerating}
            aria-label="Regenerate short answer question"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-950 hover:bg-slate-100 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isRegenerating ? "animate-spin" : ""}`}
            />
            <span>Swap</span>
          </button>
        </div>
      </div>

      <h3 className="text-base font-medium text-slate-950 leading-relaxed max-w-[74ch]">
        {question.question}
      </h3>

      {showAnswer && (
        <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
          <div>
            <div className="text-xs font-semibold text-emerald-800 mb-1">
              Model Answer
            </div>
            <p className="text-sm text-slate-700 leading-relaxed max-w-[74ch]">
              {question.modelAnswer}
            </p>
          </div>

          {question.keyPoints.length > 0 && (
            <div>
              <div className="text-xs font-medium text-slate-700 mb-1.5">
                Grading Rubric Key Points
              </div>
              <ul className="space-y-1 text-sm text-slate-600 list-disc list-inside max-w-[74ch]">
                {question.keyPoints.map((kp, idx) => (
                  <li key={idx}>{kp}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
