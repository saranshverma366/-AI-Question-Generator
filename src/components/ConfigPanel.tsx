import type { RefObject } from "react";
import { Loader2, ArrowRight } from "lucide-react";
import type { DifficultyLevel, GenerationConfig } from "../types";

const DIFFICULTIES: DifficultyLevel[] = [
  "Foundational",
  "Intermediate",
  "Advanced",
  "Mixed",
];

const LANGUAGES = [
  "Python",
  "TypeScript",
  "JavaScript",
  "Java",
  "C++",
  "SQL",
];

export const EXAMPLE_TOPICS = [
  {
    label: "Binary Trees & Graph Traversal",
    topic:
      "Binary search trees, BFS vs DFS traversal, shortest paths, and tree balancing",
    language: "Python",
  },
  {
    label: "REST APIs & Web Security",
    topic:
      "HTTP semantics, RESTful API design, idempotency, CORS, JWT authentication, and XSS/CSRF mitigation",
    language: "TypeScript",
  },
  {
    label: "SQL Indexing & Transactions",
    topic:
      "B-tree indexes, query execution plans, ACID properties, isolation levels, and preventing deadlocks",
    language: "SQL",
  },
  {
    label: "Cellular Respiration & ATP",
    topic:
      "Glycolysis, citric acid cycle, oxidative phosphorylation, and chemiosmosis in eukaryotic cells",
    language: "Python",
  },
  {
    label: "React Hooks & Rendering",
    topic:
      "React reconciliation, useEffect cleanup, stale closures, memoization, and state batching",
    language: "TypeScript",
  },
];

interface ConfigPanelProps {
  config: GenerationConfig;
  onChange: (next: GenerationConfig) => void;
  onSubmit: () => void;
  isGenerating: boolean;
  topicInputRef: RefObject<HTMLTextAreaElement | null>;
}

export function ConfigPanel({
  config,
  onChange,
  onSubmit,
  isGenerating,
  topicInputRef,
}: ConfigPanelProps) {
  const totalQuestions =
    config.mcqCount + config.codingCount + config.shortAnswerCount;
  const canSubmit =
    config.topic.trim().length >= 2 && totalQuestions > 0 && !isGenerating;

  return (
    <aside className="w-full lg:w-[370px] xl:w-[390px] shrink-0 no-print">
      <div className="bg-white border border-slate-200 rounded-xl p-6 lg:sticky lg:top-24">
        <div className="pb-5 border-b border-slate-100">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Assessment Blueprint
          </h2>
          <p className="mt-1 text-sm text-slate-500 leading-relaxed">
            Specify a subject, paste lecture notes, and choose your exact mix of
            questions.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (canSubmit) onSubmit();
          }}
          className="mt-5 space-y-6"
        >
          {/* Topic input */}
          <div>
            <div className="flex items-baseline justify-between mb-1.5">
              <label
                htmlFor="topic-input"
                className="text-sm font-medium text-slate-800"
              >
                Topic or study material
              </label>
              <span className="text-xs text-slate-400 font-mono tabular-nums">
                {config.topic.length}/4000
              </span>
            </div>
            <textarea
              ref={topicInputRef}
              id="topic-input"
              rows={4}
              maxLength={4000}
              value={config.topic}
              onChange={(e) =>
                onChange({ ...config, topic: e.target.value })
              }
              placeholder="e.g., Dynamic programming memoization vs tabulation, or paste a syllabus paragraph..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/15 transition-colors resize-y"
            />

            {/* Quick topic links as clean typography */}
            <div className="mt-2.5">
              <span className="text-xs text-slate-400 block mb-1.5">
                Try a sample topic:
              </span>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                {EXAMPLE_TOPICS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      onChange({
                        ...config,
                        topic: preset.topic,
                        codingLanguage: preset.language,
                      })
                    }
                    className="text-sky-700 hover:text-sky-900 underline decoration-sky-200 hover:decoration-sky-600 underline-offset-2 transition-colors cursor-pointer text-left"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Difficulty segmented control */}
          <div>
            <span className="text-sm font-medium text-slate-800 block mb-2">
              Difficulty level
            </span>
            <div
              role="radiogroup"
              aria-label="Difficulty level"
              className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg"
            >
              {DIFFICULTIES.map((level) => {
                const active = config.difficulty === level;
                return (
                  <button
                    key={level}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onChange({ ...config, difficulty: level })}
                    className={`px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? "bg-white text-slate-950 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {level}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Question Mix Sliders */}
          <div className="space-y-4 pt-1">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-medium text-slate-800">
                Question mix
              </span>
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                {totalQuestions} {totalQuestions === 1 ? "item" : "items"} total
              </span>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="mcq-slider" className="text-slate-600">
                  Multiple-choice (MCQs)
                </label>
                <span className="font-mono font-medium text-slate-900 tabular-nums">
                  {config.mcqCount}
                </span>
              </div>
              <input
                id="mcq-slider"
                type="range"
                min={0}
                max={10}
                step={1}
                value={config.mcqCount}
                onChange={(e) =>
                  onChange({ ...config, mcqCount: Number(e.target.value) })
                }
                className="studio-slider"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="coding-slider" className="text-slate-600">
                  Coding questions
                </label>
                <span className="font-mono font-medium text-slate-900 tabular-nums">
                  {config.codingCount}
                </span>
              </div>
              <input
                id="coding-slider"
                type="range"
                min={0}
                max={6}
                step={1}
                value={config.codingCount}
                onChange={(e) =>
                  onChange({ ...config, codingCount: Number(e.target.value) })
                }
                className="studio-slider"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="short-slider" className="text-slate-600">
                  Short-answer questions
                </label>
                <span className="font-mono font-medium text-slate-900 tabular-nums">
                  {config.shortAnswerCount}
                </span>
              </div>
              <input
                id="short-slider"
                type="range"
                min={0}
                max={8}
                step={1}
                value={config.shortAnswerCount}
                onChange={(e) =>
                  onChange({
                    ...config,
                    shortAnswerCount: Number(e.target.value),
                  })
                }
                className="studio-slider"
              />
            </div>
          </div>

          {/* Coding language selector when coding questions > 0 */}
          {config.codingCount > 0 && (
            <div>
              <label
                htmlFor="coding-language"
                className="text-sm font-medium text-slate-800 block mb-1.5"
              >
                Coding language
              </label>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
                {LANGUAGES.map((lang) => {
                  const active = config.codingLanguage === lang;
                  return (
                    <button
                      key={lang}
                      type="button"
                      onClick={() =>
                        onChange({ ...config, codingLanguage: lang })
                      }
                      className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? "bg-white text-slate-950 shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {lang}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Optional focus */}
          <div>
            <label
              htmlFor="custom-instructions"
              className="text-sm font-medium text-slate-800 block mb-1.5"
            >
              Focus or exam style{" "}
              <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <input
              id="custom-instructions"
              type="text"
              maxLength={500}
              value={config.customInstructions}
              onChange={(e) =>
                onChange({ ...config, customInstructions: e.target.value })
              }
              placeholder="e.g., Emphasize edge cases, university midterm level"
              className="w-full rounded-lg border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/15 transition-colors"
            />
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={!canSubmit}
            className="w-full flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Generating {totalQuestions} questions…</span>
              </>
            ) : (
              <>
                <span>Generate Question Set</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

          {totalQuestions === 0 && (
            <p className="text-xs text-red-600">
              Set at least one question count above zero to generate.
            </p>
          )}
        </form>
      </div>
    </aside>
  );
}
