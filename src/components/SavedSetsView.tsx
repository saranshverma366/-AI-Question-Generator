import { Trash2, ArrowUpRight, Download } from "lucide-react";
import type { QuestionSet } from "../types";
import {
  downloadFile,
  formatQuestionSetAsMarkdown,
  slugifyFilename,
} from "../utils/export";

interface SavedSetsViewProps {
  sets: QuestionSet[];
  activeSetId: string | null;
  onOpenSet: (id: string) => void;
  onDeleteSet: (id: string) => void;
  onStartNew: () => void;
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function SavedSetsView({
  sets,
  activeSetId,
  onOpenSet,
  onDeleteSet,
  onStartNew,
}: SavedSetsViewProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-950">
            Saved Question Sets
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Generated assessments are stored locally in your browser so you can
            revisit, practice, or export them anytime.
          </p>
        </div>

        <button
          type="button"
          onClick={onStartNew}
          className="px-4 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          Generate New Set
        </button>
      </div>

      {sets.length === 0 ? (
        <div className="py-16 text-center max-w-md mx-auto">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            No saved assessments yet
          </h2>
          <p className="mt-2 text-sm text-slate-500 leading-relaxed">
            Generate your first question set from the Studio panel on the left,
            and it will automatically appear here.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200">
          {sets.map((set) => {
            const total =
              set.mcqs.length +
              set.codingQuestions.length +
              set.shortAnswerQuestions.length;
            const isCurrent = set.id === activeSetId;

            return (
              <div
                key={set.id}
                className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 mb-1">
                    <span>{formatDate(set.createdAt)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{set.config.difficulty}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {total} total ({set.mcqs.length} MCQ,{" "}
                      {set.codingQuestions.length} Coding,{" "}
                      {set.shortAnswerQuestions.length} Short)
                    </span>
                    {isCurrent && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-sky-700">
                          Currently open
                        </span>
                      </>
                    )}
                  </div>
                  <h3 className="font-display text-base font-semibold text-slate-950 truncate">
                    {set.title}
                  </h3>
                  {set.topicSummary && (
                    <p className="mt-0.5 text-sm text-slate-600 line-clamp-1">
                      {set.topicSummary}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenSet(set.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span>Open</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const md = formatQuestionSetAsMarkdown(set, true);
                      downloadFile(
                        md,
                        `${slugifyFilename(set.title)}.md`,
                        "text/markdown;charset=utf-8"
                      );
                    }}
                    aria-label={`Download ${set.title}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-950 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSet(set.id)}
                    aria-label={`Delete ${set.title}`}
                    className="inline-flex items-center p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
