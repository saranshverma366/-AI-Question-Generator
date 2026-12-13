/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  ChevronDown,
  Copy,
  Download,
  Eye,
  EyeOff,
  Play,
  Printer,
  RefreshCw,
} from "lucide-react";
import type {
  CodingQuestion,
  GenerationConfig,
  McqQuestion,
  QuestionFilter,
  QuestionSet,
  ShortAnswerQuestion,
  WorkspaceView,
} from "./types";
import { generateQuestionSet, regenerateSingleQuestion } from "./utils/api";
import {
  downloadFile,
  formatQuestionSetAsMarkdown,
  slugifyFilename,
} from "./utils/export";
import { TopBar } from "./components/TopBar";
import { ConfigPanel } from "./components/ConfigPanel";
import { EmptyStudioState } from "./components/EmptyStudioState";
import {
  CodingCard,
  McqCard,
  ShortAnswerCard,
} from "./components/QuestionCards";
import { PracticeView } from "./components/PracticeView";
import { AnswerKeyView } from "./components/AnswerKeyView";
import { SavedSetsView } from "./components/SavedSetsView";

const STORAGE_KEY = "questioncraft.savedSets.v1";

const DEFAULT_CONFIG: GenerationConfig = {
  topic: "",
  difficulty: "Intermediate",
  mcqCount: 4,
  codingCount: 2,
  shortAnswerCount: 3,
  codingLanguage: "Python",
  customInstructions: "",
};

function loadSavedSets(): QuestionSet[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [savedSets, setSavedSets] = useState<QuestionSet[]>(() =>
    loadSavedSets()
  );
  const [activeSetId, setActiveSetId] = useState<string | null>(() => {
    const initial = loadSavedSets();
    return initial.length > 0 ? initial[0].id : null;
  });
  const [config, setConfig] = useState<GenerationConfig>(() => {
    const initial = loadSavedSets();
    return initial.length > 0 ? initial[0].config : DEFAULT_CONFIG;
  });

  const [activeView, setActiveView] = useState<WorkspaceView>("studio");
  const [filter, setFilter] = useState<QuestionFilter>("all");
  const [globalShowAnswers, setGlobalShowAnswers] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [regeneratingKey, setRegeneratingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [copiedAll, setCopiedAll] = useState(false);

  const topicInputRef = useRef<HTMLTextAreaElement | null>(null);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);

  const activeSet = savedSets.find((s) => s.id === activeSetId) ?? null;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedSets.slice(0, 20)));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedSets]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(event.target as Node)
      ) {
        setExportOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const runGeneration = async (targetConfig: GenerationConfig) => {
    setError(null);
    setIsGenerating(true);
    setActiveView("studio");
    setFilter("all");

    try {
      const payload = await generateQuestionSet(targetConfig);
      const newSet: QuestionSet = {
        id: `set-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
        config: { ...targetConfig },
        title: payload.title,
        topicSummary: payload.topicSummary,
        mcqs: payload.mcqs.map((q, idx) => ({
          ...q,
          id: q.id || `mcq-${Date.now()}-${idx}`,
        })),
        codingQuestions: payload.codingQuestions.map((q, idx) => ({
          ...q,
          id: q.id || `code-${Date.now()}-${idx}`,
        })),
        shortAnswerQuestions: payload.shortAnswerQuestions.map((q, idx) => ({
          ...q,
          id: q.id || `sa-${Date.now()}-${idx}`,
        })),
      };

      setSavedSets((prev) => [newSet, ...prev]);
      setActiveSetId(newSet.id);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while generating questions."
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSwapQuestion = async (
    type: "mcq" | "coding" | "shortAnswer",
    index: number
  ) => {
    if (!activeSet) return;
    const key = `${type}-${index}`;
    setRegeneratingKey(key);
    setError(null);

    try {
      const avoidPrompts = [
        ...activeSet.mcqs.map((q) => q.question),
        ...activeSet.codingQuestions.map((q) => `${q.title}: ${q.prompt}`),
        ...activeSet.shortAnswerQuestions.map((q) => q.question),
      ];

      const replacement = await regenerateSingleQuestion({
        topic: activeSet.config.topic,
        questionType: type,
        difficulty: activeSet.config.difficulty,
        codingLanguage: activeSet.config.codingLanguage,
        avoidPrompts,
      });

      setSavedSets((prev) =>
        prev.map((set) => {
          if (set.id !== activeSet.id) return set;
          if (type === "mcq") {
            const next = [...set.mcqs];
            const item = replacement as McqQuestion;
            next[index] = { ...item, id: `mcq-${Date.now()}-${index}` };
            return { ...set, mcqs: next };
          }
          if (type === "coding") {
            const next = [...set.codingQuestions];
            const item = replacement as CodingQuestion;
            next[index] = { ...item, id: `code-${Date.now()}-${index}` };
            return { ...set, codingQuestions: next };
          }
          const next = [...set.shortAnswerQuestions];
          const item = replacement as ShortAnswerQuestion;
          next[index] = { ...item, id: `sa-${Date.now()}-${index}` };
          return { ...set, shortAnswerQuestions: next };
        })
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not swap this question."
      );
    } finally {
      setRegeneratingKey(null);
    }
  };

  const handleDeleteSet = (id: string) => {
    setSavedSets((prev) => {
      const next = prev.filter((s) => s.id !== id);
      if (activeSetId === id) {
        setActiveSetId(next.length > 0 ? next[0].id : null);
      }
      return next;
    });
  };

  const handleOpenSet = (id: string) => {
    const found = savedSets.find((s) => s.id === id);
    if (!found) return;
    setActiveSetId(found.id);
    setConfig(found.config);
    setFilter("all");
    setActiveView("studio");
  };

  const handlePrimaryHeaderAction = () => {
    if (activeSet) {
      window.print();
    } else {
      setActiveView("studio");
      topicInputRef.current?.focus();
    }
  };

  const handleCopyMarkdown = async (includeAnswers: boolean) => {
    if (!activeSet) return;
    await navigator.clipboard.writeText(
      formatQuestionSetAsMarkdown(activeSet, includeAnswers)
    );
    setCopiedAll(true);
    setExportOpen(false);
    setTimeout(() => setCopiedAll(false), 1800);
  };

  const handleDownloadMarkdown = (includeAnswers: boolean) => {
    if (!activeSet) return;
    const md = formatQuestionSetAsMarkdown(activeSet, includeAnswers);
    const suffix = includeAnswers ? "with-answers" : "questions-only";
    downloadFile(
      md,
      `${slugifyFilename(activeSet.title)}-${suffix}.md`,
      "text/markdown;charset=utf-8"
    );
    setExportOpen(false);
  };

  const handleDownloadJson = () => {
    if (!activeSet) return;
    downloadFile(
      JSON.stringify(activeSet, null, 2),
      `${slugifyFilename(activeSet.title)}.json`,
      "application/json;charset=utf-8"
    );
    setExportOpen(false);
  };

  const totalCount = activeSet
    ? activeSet.mcqs.length +
      activeSet.codingQuestions.length +
      activeSet.shortAnswerQuestions.length
    : 0;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        activeView={activeView}
        onSelectView={setActiveView}
        savedCount={savedSets.length}
        hasActiveSet={Boolean(activeSet)}
        onPrimaryAction={handlePrimaryHeaderAction}
      />

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-7 lg:py-9">
        <div className="flex flex-col lg:flex-row items-start gap-7 xl:gap-9">
          {/* Left Control Deck: visible in Studio and when empty */}
          {activeView === "studio" && (
            <ConfigPanel
              config={config}
              onChange={setConfig}
              onSubmit={() => runGeneration(config)}
              isGenerating={isGenerating}
              topicInputRef={topicInputRef}
            />
          )}

          {/* Right Primary Workspace */}
          <div className="flex-1 min-w-0 w-full">
            {error && (
              <div
                role="alert"
                className="mb-6 bg-red-50 border border-red-200 rounded-xl px-4 py-3.5 flex items-start justify-between gap-3 text-sm text-red-800 no-print"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setError(null)}
                  className="text-xs font-medium text-red-700 hover:text-red-950 underline underline-offset-2 shrink-0 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* View: Saved Sets */}
            {activeView === "saved" && (
              <SavedSetsView
                sets={savedSets}
                activeSetId={activeSetId}
                onOpenSet={handleOpenSet}
                onDeleteSet={handleDeleteSet}
                onStartNew={() => {
                  setActiveView("studio");
                  setTimeout(() => topicInputRef.current?.focus(), 60);
                }}
              />
            )}

            {/* View: Practice Mode */}
            {activeView === "practice" &&
              (activeSet ? (
                <PracticeView
                  key={activeSet.id}
                  questionSet={activeSet}
                  onGoToStudio={() => setActiveView("studio")}
                />
              ) : (
                <NoSetSelectedNotice
                  heading="Generate a question set to start practicing"
                  description="Create MCQs, coding tasks, or short-answer questions in the Studio first, then return here for interactive self-testing and AI rubric grading."
                  onAction={() => setActiveView("studio")}
                />
              ))}

            {/* View: Answer Key */}
            {activeView === "answerKey" &&
              (activeSet ? (
                <AnswerKeyView questionSet={activeSet} />
              ) : (
                <NoSetSelectedNotice
                  heading="No answer key available yet"
                  description="Once you generate a question set in the Studio, its complete answer key, code solutions, and grading rubrics will appear here."
                  onAction={() => setActiveView("studio")}
                />
              ))}

            {/* View: Studio */}
            {activeView === "studio" && (
              <>
                {isGenerating ? (
                  <LoadingSkeleton config={config} />
                ) : !activeSet ? (
                  <EmptyStudioState
                    onSelectStarter={(starter) => {
                      const nextConfig: GenerationConfig = {
                        ...config,
                        topic: starter.topic,
                        codingLanguage: starter.language,
                        difficulty: starter.difficulty,
                      };
                      setConfig(nextConfig);
                      runGeneration(nextConfig);
                    }}
                  />
                ) : (
                  <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 print-container">
                    {/* Assessment Header */}
                    <div className="pb-6 border-b border-slate-200">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 mb-2">
                        <span>{activeSet.config.difficulty}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {totalCount} questions
                        </span>
                        {activeSet.codingQuestions.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">
                              {activeSet.config.codingLanguage}
                            </span>
                          </>
                        )}
                      </div>

                      <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-4">
                        <div className="min-w-0">
                          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                            {activeSet.title}
                          </h1>
                          {activeSet.topicSummary && (
                            <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-[70ch]">
                              {activeSet.topicSummary}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
                          <button
                            type="button"
                            onClick={() => setActiveView("practice")}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5" />
                            <span>Practice Mode</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setGlobalShowAnswers((v) => !v)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                          >
                            {globalShowAnswers ? (
                              <>
                                <EyeOff className="w-3.5 h-3.5" />
                                <span>Hide Answers</span>
                              </>
                            ) : (
                              <>
                                <Eye className="w-3.5 h-3.5" />
                                <span>Show Answers</span>
                              </>
                            )}
                          </button>

                          {/* Export dropdown */}
                          <div className="relative" ref={exportMenuRef}>
                            <button
                              type="button"
                              onClick={() => setExportOpen((v) => !v)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                            >
                              {copiedAll ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  <span className="text-emerald-700">
                                    Copied
                                  </span>
                                </>
                              ) : (
                                <>
                                  <Download className="w-3.5 h-3.5" />
                                  <span>Export</span>
                                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                                </>
                              )}
                            </button>

                            {exportOpen && (
                              <div className="absolute right-0 mt-1.5 w-56 bg-white border border-slate-200 rounded-lg shadow-lg py-1.5 z-20 text-xs">
                                <button
                                  type="button"
                                  onClick={() => handleCopyMarkdown(true)}
                                  className="w-full px-3.5 py-2 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                                >
                                  <Copy className="w-3.5 h-3.5 text-slate-400" />
                                  <span>Copy Markdown (with answers)</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleCopyMarkdown(false)}
                                  className="w-full px-3.5 py-2 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                                >
                                  <Copy className="w-3.5 h-3.5 text-slate-400" />
                                  <span>Copy Questions Only</span>
                                </button>
                                <div className="my-1 border-t border-slate-100" />
                                <button
                                  type="button"
                                  onClick={() => handleDownloadMarkdown(true)}
                                  className="w-full px-3.5 py-2 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                                >
                                  <Download className="w-3.5 h-3.5 text-slate-400" />
                                  <span>Download .md (Full Key)</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDownloadMarkdown(false)}
                                  className="w-full px-3.5 py-2 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                                >
                                  <Download className="w-3.5 h-3.5 text-slate-400" />
                                  <span>Download .md (Exam Paper)</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={handleDownloadJson}
                                  className="w-full px-3.5 py-2 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                                >
                                  <Download className="w-3.5 h-3.5 text-slate-400" />
                                  <span>Download JSON</span>
                                </button>
                                <div className="my-1 border-t border-slate-100" />
                                <button
                                  type="button"
                                  onClick={() => {
                                    setExportOpen(false);
                                    window.print();
                                  }}
                                  className="w-full px-3.5 py-2 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                                >
                                  <Printer className="w-3.5 h-3.5 text-slate-400" />
                                  <span>Print / Save as PDF</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Filter Bar */}
                      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 no-print">
                        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full">
                          {(
                            [
                              { id: "all", label: `All (${totalCount})` },
                              {
                                id: "mcq",
                                label: `Multiple Choice (${activeSet.mcqs.length})`,
                              },
                              {
                                id: "coding",
                                label: `Coding (${activeSet.codingQuestions.length})`,
                              },
                              {
                                id: "shortAnswer",
                                label: `Short Answer (${activeSet.shortAnswerQuestions.length})`,
                              },
                            ] as const
                          ).map((tab) => (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setFilter(tab.id)}
                              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                filter === tab.id
                                  ? "bg-white text-slate-950 shadow-xs"
                                  : "text-slate-600 hover:text-slate-900"
                              }`}
                            >
                              {tab.label}
                            </button>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() => runGeneration(activeSet.config)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Regenerate full set</span>
                        </button>
                      </div>
                    </div>

                    {/* Question Lists */}
                    <div>
                      {/* MCQs */}
                      {(filter === "all" || filter === "mcq") &&
                        activeSet.mcqs.length > 0 && (
                          <section className="pt-2">
                            {filter === "all" && (
                              <h2 className="font-display text-sm font-semibold text-slate-500 pt-6 pb-1">
                                Multiple-Choice Questions
                              </h2>
                            )}
                            <div>
                              {activeSet.mcqs.map((q, idx) => (
                                <McqCard
                                  key={q.id}
                                  question={q}
                                  index={idx + 1}
                                  globalShowAnswers={globalShowAnswers}
                                  isRegenerating={
                                    regeneratingKey === `mcq-${idx}`
                                  }
                                  onRegenerate={() =>
                                    handleSwapQuestion("mcq", idx)
                                  }
                                />
                              ))}
                            </div>
                          </section>
                        )}

                      {/* Coding Questions */}
                      {(filter === "all" || filter === "coding") &&
                        activeSet.codingQuestions.length > 0 && (
                          <section
                            className={
                              filter === "all" && activeSet.mcqs.length > 0
                                ? "pt-4 border-t border-slate-200"
                                : "pt-2"
                            }
                          >
                            {filter === "all" && (
                              <h2 className="font-display text-sm font-semibold text-slate-500 pt-6 pb-1">
                                Coding Questions
                              </h2>
                            )}
                            <div>
                              {activeSet.codingQuestions.map((q, idx) => (
                                <CodingCard
                                  key={q.id}
                                  question={q}
                                  index={
                                    filter === "all"
                                      ? activeSet.mcqs.length + idx + 1
                                      : idx + 1
                                  }
                                  globalShowAnswers={globalShowAnswers}
                                  isRegenerating={
                                    regeneratingKey === `coding-${idx}`
                                  }
                                  onRegenerate={() =>
                                    handleSwapQuestion("coding", idx)
                                  }
                                />
                              ))}
                            </div>
                          </section>
                        )}

                      {/* Short Answer Questions */}
                      {(filter === "all" || filter === "shortAnswer") &&
                        activeSet.shortAnswerQuestions.length > 0 && (
                          <section
                            className={
                              filter === "all" &&
                              (activeSet.mcqs.length > 0 ||
                                activeSet.codingQuestions.length > 0)
                                ? "pt-4 border-t border-slate-200"
                                : "pt-2"
                            }
                          >
                            {filter === "all" && (
                              <h2 className="font-display text-sm font-semibold text-slate-500 pt-6 pb-1">
                                Short-Answer Questions
                              </h2>
                            )}
                            <div>
                              {activeSet.shortAnswerQuestions.map((q, idx) => (
                                <ShortAnswerCard
                                  key={q.id}
                                  question={q}
                                  index={
                                    filter === "all"
                                      ? activeSet.mcqs.length +
                                        activeSet.codingQuestions.length +
                                        idx +
                                        1
                                      : idx + 1
                                  }
                                  globalShowAnswers={globalShowAnswers}
                                  isRegenerating={
                                    regeneratingKey === `shortAnswer-${idx}`
                                  }
                                  onRegenerate={() =>
                                    handleSwapQuestion("shortAnswer", idx)
                                  }
                                />
                              ))}
                            </div>
                          </section>
                        )}

                      {/* Empty filter message */}
                      {((filter === "mcq" && activeSet.mcqs.length === 0) ||
                        (filter === "coding" &&
                          activeSet.codingQuestions.length === 0) ||
                        (filter === "shortAnswer" &&
                          activeSet.shortAnswerQuestions.length === 0)) && (
                        <div className="py-14 text-center text-sm text-slate-500">
                          No questions of this type were included in the current
                          blueprint. Adjust the sliders on the left and
                          regenerate to add them.
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

function LoadingSkeleton({ config }: { config: GenerationConfig }) {
  const total = config.mcqCount + config.codingCount + config.shortAnswerCount;
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
      <div className="pb-6 border-b border-slate-200">
        <div className="text-xs font-medium text-sky-700 mb-2">
          Drafting {total} tailored questions and reference answers…
        </div>
        <div className="h-7 w-2/3 bg-slate-200/80 rounded animate-pulse" />
        <div className="mt-3 h-4 w-5/6 bg-slate-100 rounded animate-pulse" />
      </div>

      {[1, 2, 3].map((item) => (
        <div
          key={item}
          className="py-4 border-b border-slate-100 last:border-b-0 space-y-3"
        >
          <div className="h-3.5 w-48 bg-slate-100 rounded animate-pulse" />
          <div className="h-5 w-4/5 bg-slate-200/70 rounded animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
            <div className="h-11 bg-slate-100/80 rounded-lg animate-pulse" />
            <div className="h-11 bg-slate-100/80 rounded-lg animate-pulse" />
            <div className="h-11 bg-slate-100/80 rounded-lg animate-pulse" />
            <div className="h-11 bg-slate-100/80 rounded-lg animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  );
}

function NoSetSelectedNotice({
  heading,
  description,
  onAction,
}: {
  heading: string;
  description: string;
  onAction: () => void;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto">
      <h1 className="font-display text-xl font-semibold text-slate-950">
        {heading}
      </h1>
      <p className="mt-2 text-sm text-slate-600 leading-relaxed">
        {description}
      </p>
      <button
        type="button"
        onClick={onAction}
        className="mt-6 px-4 py-2.5 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors cursor-pointer"
      >
        Open Studio
      </button>
    </div>
  );
}
