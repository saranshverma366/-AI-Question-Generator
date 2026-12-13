import type {
  CodingQuestion,
  EvaluationResult,
  GenerationConfig,
  McqQuestion,
  ShortAnswerQuestion,
} from "../types";

export interface GeneratedPayload {
  title: string;
  topicSummary: string;
  mcqs: McqQuestion[];
  codingQuestions: CodingQuestion[];
  shortAnswerQuestions: ShortAnswerQuestion[];
}

export async function generateQuestionSet(
  config: GenerationConfig
): Promise<GeneratedPayload> {
  const response = await fetch("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(config),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data as GeneratedPayload;
}

export async function regenerateSingleQuestion(params: {
  topic: string;
  questionType: "mcq" | "coding" | "shortAnswer";
  difficulty: string;
  codingLanguage: string;
  avoidPrompts: string[];
}): Promise<McqQuestion | CodingQuestion | ShortAnswerQuestion> {
  const response = await fetch("/api/regenerate-question", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Regeneration failed (${response.status})`);
  }
  return data;
}

export async function evaluateSubmission(params: {
  questionType: "coding" | "shortAnswer";
  questionPrompt: string;
  referenceAnswer: string;
  rubricPoints?: string[];
  userAnswer: string;
  maxScore: number;
  language?: string;
}): Promise<EvaluationResult> {
  const response = await fetch("/api/evaluate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Evaluation failed (${response.status})`);
  }
  return data as EvaluationResult;
}
