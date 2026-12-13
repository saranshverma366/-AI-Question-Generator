import { ArrowRight } from "lucide-react";

interface QuickStarter {
  title: string;
  meta: string;
  topic: string;
  language: string;
  difficulty: "Foundational" | "Intermediate" | "Advanced" | "Mixed";
}

const QUICK_STARTERS: QuickStarter[] = [
  {
    title: "Hash Tables & Collision Resolution",
    meta: "Computer Science · Python · Intermediate",
    topic:
      "Hash functions, load factor, separate chaining vs open addressing, and amortized O(1) operations",
    language: "Python",
    difficulty: "Intermediate",
  },
  {
    title: "Async JavaScript & The Event Loop",
    meta: "Web Engineering · TypeScript · Intermediate",
    topic:
      "Call stack, microtask vs macrotask queues, Promises, async/await error propagation, and race conditions",
    language: "TypeScript",
    difficulty: "Intermediate",
  },
  {
    title: "SQL Joins, Window Functions & Indexes",
    meta: "Databases · SQL · Advanced",
    topic:
      "Inner/outer joins, window functions (ROW_NUMBER, RANK, running totals), composite indexes, and query plans",
    language: "SQL",
    difficulty: "Advanced",
  },
];

interface EmptyStudioStateProps {
  onSelectStarter: (starter: QuickStarter) => void;
}

export function EmptyStudioState({ onSelectStarter }: EmptyStudioStateProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-7 sm:p-10">
      <div className="max-w-2xl">
        <div className="text-xs font-medium text-sky-700 mb-2.5">
          Assessment Authoring Studio
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 leading-[1.15]">
          Turn any topic into a complete, answer-keyed question set.
        </h1>
        <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-[62ch]">
          Enter a subject or paste study notes in the blueprint panel on the
          left. QuestionCraft builds balanced multiple-choice items, coding
          tasks, and short-answer prompts—complete with verified solutions and
          grading rubrics.
        </p>
      </div>

      {/* 3-column structured overview separated cleanly by hairline borders */}
      <div className="mt-10 pt-8 border-t border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <div className="font-mono text-xs font-semibold text-slate-400 mb-2">
            01.
          </div>
          <h2 className="font-display text-base font-semibold text-slate-950">
            Multiple-Choice Questions
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
            Four plausible options calibrated to Bloom&apos;s taxonomy, paired
            with clear explanations that address common misconceptions.
          </p>
        </div>

        <div>
          <div className="font-mono text-xs font-semibold text-slate-400 mb-2">
            02.
          </div>
          <h2 className="font-display text-base font-semibold text-slate-950">
            Coding Challenges
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
            Language-specific problem specs with constraints, worked examples,
            starter stubs, hints, reference code, and Big-O analysis.
          </p>
        </div>

        <div>
          <div className="font-mono text-xs font-semibold text-slate-400 mb-2">
            03.
          </div>
          <h2 className="font-display text-base font-semibold text-slate-950">
            Short-Answer & Rubrics
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
            Conceptual synthesis prompts with full model answers, point
            allocations, and rubric checklists for consistent grading.
          </p>
        </div>
      </div>

      {/* Instant one-click starter topics */}
      <div className="mt-10 pt-8 border-t border-slate-200">
        <div className="text-sm font-semibold text-slate-900 mb-4">
          Or generate a sample assessment immediately
        </div>
        <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
          {QUICK_STARTERS.map((starter) => (
            <button
              key={starter.title}
              type="button"
              onClick={() => onSelectStarter(starter)}
              className="w-full py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50/80 px-2 -mx-2 rounded-lg transition-colors group cursor-pointer"
            >
              <div className="min-w-0">
                <div className="text-xs text-slate-500 mb-0.5">
                  {starter.meta}
                </div>
                <div className="font-display text-base font-semibold text-slate-900 group-hover:text-sky-700 transition-colors">
                  {starter.title}
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 whitespace-nowrap shrink-0">
                <span>Generate</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
