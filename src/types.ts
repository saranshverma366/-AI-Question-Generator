export type DifficultyLevel = "Foundational" | "Intermediate" | "Advanced" | "Mixed";

export type QuestionFilter = "all" | "mcq" | "coding" | "shortAnswer";

export type WorkspaceView = "studio" | "practice" | "answerKey" | "saved";

export interface McqQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  difficulty: string;
  cognitiveLevel: string;
  subtopic: string;
}

export interface CodingExample {
  input: string;
  output: string;
  explanation: string;
}

export interface CodingQuestion {
  id: string;
  title: string;
  prompt: string;
  language: string;
  difficulty: string;
  constraints: string[];
  examples: CodingExample[];
  starterCode: string;
  hints: string[];
  solutionCode: string;
  solutionExplanation: string;
  timeComplexity: string;
  spaceComplexity: string;
  subtopic: string;
}

export interface ShortAnswerQuestion {
  id: string;
  question: string;
  modelAnswer: string;
  keyPoints: string[];
  difficulty: string;
  suggestedPoints: number;
  subtopic: string;
}

export interface GenerationConfig {
  topic: string;
  difficulty: DifficultyLevel;
  mcqCount: number;
  codingCount: number;
  shortAnswerCount: number;
  codingLanguage: string;
  customInstructions: string;
}

export interface QuestionSet {
  id: string;
  createdAt: string;
  config: GenerationConfig;
  title: string;
  topicSummary: string;
  mcqs: McqQuestion[];
  codingQuestions: CodingQuestion[];
  shortAnswerQuestions: ShortAnswerQuestion[];
}

export interface EvaluationResult {
  score: number;
  maxScore: number;
  verdict: "Strong" | "Partial" | "Needs Revision" | string;
  strengths: string[];
  improvements: string[];
  feedback: string;
}
