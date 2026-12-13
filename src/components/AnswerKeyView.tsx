import { Check, Copy, Download, Printer } from "lucide-react";
import { useState } from "react";
import type { QuestionSet } from "../types";
import {
  downloadFile,
  formatQuestionSetAsMarkdown,
  slugifyFilename,
} from "../utils/export";

const LETTERS = ["A", "B", "C", "D", "E", "F"];

interface AnswerKeyViewProps {
  questionSet: QuestionSet;
}

export function AnswerKeyView({ questionSet }: AnswerKeyViewProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyMarkdown = async () => {
    const md = formatQuestionSetAsMarkdown(questionSet, true);
    await navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadMarkdown = () => {
    const md = formatQuestionSetAsMarkdown(questionSet, true);
    downloadFile(
      md,
      `${slugifyFilename(questionSet.title)}-answer-key.md`,
      "text/markdown;charset=utf-8"
    );
  };

  let counter = 1;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 print-container">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="text-xs text-slate-500 mb-1">
            Complete Answer Key & Grading Rubric · {questionSet.config.difficulty}
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-950">
            {questionSet.title}
          </h1>
          {questionSet.topicSummary && (
            <p className="mt-1.5 text-sm text-slate-600 max-w-[68ch]">
              {questionSet.topicSummary}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print shrink-0">
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-700">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Markdown</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download .md</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Key</span>
          </button>
        </div>
      </div>

      {/* MCQ Key */}
      {questionSet.mcqs.length > 0 && (
        <section className="pt-7">
          <h2 className="font-display text-lg font-semibold text-slate-950 mb-4">
            Multiple-Choice Key
          </h2>
          <div className="divide-y divide-slate-200">
            {questionSet.mcqs.map((q) => {
              const num = counter++;
              const letter = LETTERS[q.correctIndex] ?? String(q.correctIndex + 1);
              return (
                <div
                  key={q.id}
                  className="py-4 first:pt-0 print-break-avoid space-y-1.5"
                >
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      {String(num).padStart(2, "0")}.
                    </span>
                    <span className="text-sm font-medium text-slate-900">
                      {q.question}
                    </span>
                  </div>
                  <div className="pl-7 space-y-1">
                    <div className="text-sm font-semibold text-emerald-800">
                      Correct Answer: {letter}. {q.options[q.correctIndex]}
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed max-w-[74ch]">
                      {q.explanation}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Coding Key */}
      {questionSet.codingQuestions.length > 0 && (
        <section className="pt-8 mt-6 border-t border-slate-200">
          <h2 className="font-display text-lg font-semibold text-slate-950 mb-4">
            Coding Reference Solutions
          </h2>
          <div className="divide-y divide-slate-200">
            {questionSet.codingQuestions.map((q) => {
              const num = counter++;
              return (
                <div
                  key={q.id}
                  className="py-5 first:pt-0 print-break-avoid space-y-3"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                        {String(num).padStart(2, "0")}.
                      </span>
                      <h3 className="font-display text-base font-semibold text-slate-950">
                        {q.title}
                      </h3>
                    </div>
                    <div className="text-xs font-mono text-slate-500">
                      {q.language} · Time: {q.timeComplexity} · Space:{" "}
                      {q.spaceComplexity}
                    </div>
                  </div>
                  <pre className="bg-slate-900 text-slate-100 rounded-lg p-4 text-xs font-mono leading-relaxed overflow-x-auto">
                    <code>{q.solutionCode}</code>
                  </pre>
                  <p className="text-sm text-slate-600 leading-relaxed max-w-[74ch]">
                    {q.solutionExplanation}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Short Answer Key */}
      {questionSet.shortAnswerQuestions.length > 0 && (
        <section className="pt-8 mt-6 border-t border-slate-200">
          <h2 className="font-display text-lg font-semibold text-slate-950 mb-4">
            Short-Answer Model Responses & Rubrics
          </h2>
          <div className="divide-y divide-slate-200">
            {questionSet.shortAnswerQuestions.map((q) => {
              const num = counter++;
              return (
                <div
                  key={q.id}
                  className="py-5 first:pt-0 print-break-avoid space-y-2.5"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                        {String(num).padStart(2, "0")}.
                      </span>
                      <span className="text-sm font-medium text-slate-950">
                        {q.question}
                      </span>
                    </div>
                    <span className="text-xs font-mono text-slate-500 tabular-nums shrink-0">
                      {q.suggestedPoints} pts
                    </span>
                  </div>
                  <div className="pl-7 space-y-2">
                    <p className="text-sm text-slate-700 leading-relaxed max-w-[74ch]">
                      {q.modelAnswer}
                    </p>
                    {q.keyPoints.length > 0 && (
                      <ul className="space-y-1 text-xs text-slate-600 list-disc list-inside">
                        {q.keyPoints.map((kp, i) => (
                          <li key={i}>{kp}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
