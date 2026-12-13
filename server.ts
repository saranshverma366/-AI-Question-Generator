import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import type { Schema } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODEL_NAME = "gemini-4-hydrogen";

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("API_KEY_MISSING");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status = (err as { status?: number })?.status;
      const message = err instanceof Error ? err.message : String(err);
      const isRetryable =
        status === 429 ||
        status === 503 ||
        message.includes("503") ||
        message.includes("UNAVAILABLE");
      if (!isRetryable || attempt === maxRetries) {
        throw err;
      }
      const delayMs = 600 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

function formatApiError(err: unknown): { status: number; message: string } {
  if (err instanceof Error && err.message === "API_KEY_MISSING") {
    return {
      status: 500,
      message:
        "Gemini API key is not configured. Please check Settings > Secrets in AI Studio.",
    };
  }
  const status = (err as { status?: number })?.status;
  const rawMessage = err instanceof Error ? err.message : String(err);

  if (
    status === 403 ||
    rawMessage.includes("PERMISSION_DENIED") ||
    rawMessage.includes("API_KEY_INVALID")
  ) {
    return {
      status: 403,
      message:
        "API key authentication failed. Please check or select a valid API key in Settings > Secrets.",
    };
  }
  if (status === 429 || rawMessage.includes("RESOURCE_EXHAUSTED")) {
    return {
      status: 429,
      message:
        "Rate limit or quota reached. Please wait a moment and try again, or verify your API key tier in Settings > Secrets.",
    };
  }
  return {
    status: 500,
    message:
      rawMessage || "Failed to generate questions from Gemini. Please try again.",
  };
}

const mcqItemSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.STRING, description: "Unique short ID like mcq-1" },
    question: {
      type: Type.STRING,
      description: "Clear, unambiguous multiple-choice question prompt.",
    },
    options: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Exactly 4 distinct answer choices without A/B/C/D prefixes.",
    },
    correctIndex: {
      type: Type.INTEGER,
      description: "0-based index (0 to 3) of the single correct option.",
    },
    explanation: {
      type: Type.STRING,
      description:
        "Concise explanation of why the correct option is right and why key distractors are wrong.",
    },
    difficulty: {
      type: Type.STRING,
      description: "One of: Foundational, Intermediate, Advanced",
    },
    cognitiveLevel: {
      type: Type.STRING,
      description:
        "Bloom's taxonomy level, e.g., Recall, Understand, Apply, Analyze, Evaluate",
    },
    subtopic: {
      type: Type.STRING,
      description: "Specific sub-concept tested by this question.",
    },
  },
  required: [
    "id",
    "question",
    "options",
    "correctIndex",
    "explanation",
    "difficulty",
    "cognitiveLevel",
    "subtopic",
  ],
};

const codingItemSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.STRING, description: "Unique short ID like code-1" },
    title: {
      type: Type.STRING,
      description: "Concise problem title, e.g., Validate Balanced Brackets",
    },
    prompt: {
      type: Type.STRING,
      description:
        "Full problem statement describing the task, function signature expectations, and edge cases.",
    },
    language: {
      type: Type.STRING,
      description: "Programming language name, e.g., Python, TypeScript, SQL",
    },
    difficulty: {
      type: Type.STRING,
      description: "One of: Foundational, Intermediate, Advanced",
    },
    constraints: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "2 to 4 explicit technical constraints or input bounds.",
    },
    examples: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          input: { type: Type.STRING },
          output: { type: Type.STRING },
          explanation: { type: Type.STRING },
        },
        required: ["input", "output", "explanation"],
      },
      description: "2 concrete input/output examples.",
    },
    starterCode: {
      type: Type.STRING,
      description:
        "Clean function or query stub in the requested language for the student to complete.",
    },
    hints: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "1 to 2 progressive hints without revealing the full code.",
    },
    solutionCode: {
      type: Type.STRING,
      description: "Clean, idiomatic, bug-free reference implementation.",
    },
    solutionExplanation: {
      type: Type.STRING,
      description: "Clear walkthrough of the reference algorithm or approach.",
    },
    timeComplexity: {
      type: Type.STRING,
      description: "Big-O time complexity with brief justification, e.g., O(n) single pass",
    },
    spaceComplexity: {
      type: Type.STRING,
      description: "Big-O space complexity with brief justification, e.g., O(n) hash map",
    },
    subtopic: {
      type: Type.STRING,
      description: "Specific sub-concept tested by this coding task.",
    },
  },
  required: [
    "id",
    "title",
    "prompt",
    "language",
    "difficulty",
    "constraints",
    "examples",
    "starterCode",
    "hints",
    "solutionCode",
    "solutionExplanation",
    "timeComplexity",
    "spaceComplexity",
    "subtopic",
  ],
};

const shortAnswerItemSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.STRING, description: "Unique short ID like sa-1" },
    question: {
      type: Type.STRING,
      description:
        "Focused short-answer prompt requiring conceptual synthesis, comparison, or brief derivation.",
    },
    modelAnswer: {
      type: Type.STRING,
      description:
        "Well-structured, thorough reference answer (3 to 6 sentences).",
    },
    keyPoints: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "3 to 4 discrete rubric points an ideal answer must cover for full credit.",
    },
    difficulty: {
      type: Type.STRING,
      description: "One of: Foundational, Intermediate, Advanced",
    },
    suggestedPoints: {
      type: Type.INTEGER,
      description: "Recommended point value for grading, e.g., 4, 5, or 6.",
    },
    subtopic: {
      type: Type.STRING,
      description: "Specific sub-concept tested by this prompt.",
    },
  },
  required: [
    "id",
    "question",
    "modelAnswer",
    "keyPoints",
    "difficulty",
    "suggestedPoints",
    "subtopic",
  ],
};

const questionSetSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: "Clean, concise academic title for this question set.",
    },
    topicSummary: {
      type: Type.STRING,
      description:
        "One-sentence editorial scope summary of the concepts assessed.",
    },
    mcqs: {
      type: Type.ARRAY,
      items: mcqItemSchema,
    },
    codingQuestions: {
      type: Type.ARRAY,
      items: codingItemSchema,
    },
    shortAnswerQuestions: {
      type: Type.ARRAY,
      items: shortAnswerItemSchema,
    },
  },
  required: [
    "title",
    "topicSummary",
    "mcqs",
    "codingQuestions",
    "shortAnswerQuestions",
  ],
};

const evaluationSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    score: {
      type: Type.INTEGER,
      description: "Points earned from 0 to maxScore.",
    },
    maxScore: {
      type: Type.INTEGER,
      description: "Maximum possible points.",
    },
    verdict: {
      type: Type.STRING,
      description: "One of: Strong, Partial, Needs Revision",
    },
    strengths: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "1 to 3 concrete things the student got right.",
    },
    improvements: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "1 to 3 specific gaps, edge cases, or concepts missing from the submission.",
    },
    feedback: {
      type: Type.STRING,
      description:
        "2 to 3 sentences of constructive, encouraging academic feedback.",
    },
  },
  required: [
    "score",
    "maxScore",
    "verdict",
    "strengths",
    "improvements",
    "feedback",
  ],
};

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const parsed = typeof val === "number" ? Math.round(val) : Number(val);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, Math.min(max, parsed));
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.post("/api/generate", async (req: Request, res: Response) => {
    try {
      const body = req.body ?? {};
      const topic = typeof body.topic === "string" ? body.topic.trim() : "";
      if (!topic || topic.length < 2) {
        return res.status(400).json({
          error: "Please enter a topic or study material to generate questions.",
        });
      }
      if (topic.length > 4000) {
        return res.status(400).json({
          error: "Topic text is too long. Please keep it under 4,000 characters.",
        });
      }

      const allowedDifficulties = new Set([
        "Foundational",
        "Intermediate",
        "Advanced",
        "Mixed",
      ]);
      const difficulty =
        typeof body.difficulty === "string" &&
        allowedDifficulties.has(body.difficulty)
          ? body.difficulty
          : "Intermediate";

      const mcqCount = clampInt(body.mcqCount, 0, 10, 4);
      const codingCount = clampInt(body.codingCount, 0, 6, 2);
      const shortAnswerCount = clampInt(body.shortAnswerCount, 0, 8, 3);

      if (mcqCount + codingCount + shortAnswerCount === 0) {
        return res.status(400).json({
          error: "Select at least one question type with a count greater than 0.",
        });
      }

      const codingLanguage =
        typeof body.codingLanguage === "string" && body.codingLanguage.trim()
          ? body.codingLanguage.trim().slice(0, 40)
          : "Python";

      const customInstructions =
        typeof body.customInstructions === "string"
          ? body.customInstructions.trim().slice(0, 500)
          : "";

      const ai = getGeminiClient();

      const prompt = [
        `Generate a rigorous, well-balanced academic assessment for the following topic or source material:`,
        `---`,
        topic,
        `---`,
        ``,
        `Exact Requirements:`,
        `- Difficulty target: ${difficulty}${
          difficulty === "Mixed"
            ? " (distribute across Foundational, Intermediate, and Advanced)"
            : ""
        }`,
        `- Multiple-Choice Questions (mcqs): exactly ${mcqCount} items. ${
          mcqCount === 0
            ? "Return an empty array []."
            : "Each must have 4 plausible, distinct options (no A/B/C/D letter prefix), one unambiguously correct answer, and a clear explanation."
        }`,
        `- Coding Questions (codingQuestions): exactly ${codingCount} items in ${codingLanguage}. ${
          codingCount === 0
            ? "Return an empty array []."
            : "If the topic is non-programming (e.g., biology or finance), frame practical computational/data-modeling coding tasks directly grounded in the topic using " +
              codingLanguage +
              ". Include realistic constraints, 2 examples, clean starter code, hints, and a tested-quality reference solution with complexity analysis."
        }`,
        `- Short-Answer Questions (shortAnswerQuestions): exactly ${shortAnswerCount} items. ${
          shortAnswerCount === 0
            ? "Return an empty array []."
            : "Include a concise, high-precision model answer and 3–4 bulleted rubric criteria."
        }`,
        customInstructions ? `- Additional focus: ${customInstructions}` : "",
        ``,
        `Ensure zero duplicate questions across sections and avoid trivial phrasing.`,
      ]
        .filter(Boolean)
        .join("\n");

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction:
              "You are a senior university curriculum designer and technical interviewer. Produce accurate, unambiguous, high-signal assessment questions and verified reference answers strictly adhering to the requested JSON schema.",
            responseMimeType: "application/json",
            responseSchema: questionSetSchema,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        })
      );

      const rawText = (response.text ?? "").trim();
      if (!rawText) {
        return res
          .status(502)
          .json({ error: "Model returned an empty response. Please try again." });
      }

      const parsed = JSON.parse(rawText);
      const sanitized = {
        title: typeof parsed.title === "string" && parsed.title.trim() ? parsed.title.trim() : topic.slice(0, 80),
        topicSummary: typeof parsed.topicSummary === "string" ? parsed.topicSummary.trim() : "",
        mcqs: Array.isArray(parsed.mcqs) ? parsed.mcqs.slice(0, mcqCount) : [],
        codingQuestions: Array.isArray(parsed.codingQuestions)
          ? parsed.codingQuestions.slice(0, codingCount)
          : [],
        shortAnswerQuestions: Array.isArray(parsed.shortAnswerQuestions)
          ? parsed.shortAnswerQuestions.slice(0, shortAnswerCount)
          : [],
      };

      return res.json(sanitized);
    } catch (err) {
      const formatted = formatApiError(err);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post("/api/regenerate-question", async (req: Request, res: Response) => {
    try {
      const body = req.body ?? {};
      const topic = typeof body.topic === "string" ? body.topic.trim() : "";
      const questionType = body.questionType;
      const difficulty =
        typeof body.difficulty === "string" ? body.difficulty : "Intermediate";
      const codingLanguage =
        typeof body.codingLanguage === "string" && body.codingLanguage.trim()
          ? body.codingLanguage.trim()
          : "Python";
      const avoidPrompts = Array.isArray(body.avoidPrompts)
        ? body.avoidPrompts
            .filter((p: unknown): p is string => typeof p === "string")
            .slice(0, 15)
        : [];

      if (!topic) {
        return res.status(400).json({ error: "Topic is required." });
      }
      if (
        questionType !== "mcq" &&
        questionType !== "coding" &&
        questionType !== "shortAnswer"
      ) {
        return res.status(400).json({ error: "Invalid questionType." });
      }

      const schemaMap = {
        mcq: mcqItemSchema,
        coding: codingItemSchema,
        shortAnswer: shortAnswerItemSchema,
      };

      const typeLabels = {
        mcq: "one fresh Multiple-Choice Question (4 options without A/B/C/D prefixes, 1 correct answer, explanation)",
        coding: `one fresh Coding Question in ${codingLanguage} with starterCode, examples, constraints, hints, solutionCode, and complexity analysis`,
        shortAnswer:
          "one fresh Short-Answer Question with a clear modelAnswer and 3-4 rubric keyPoints",
      };

      const prompt = [
        `Topic: ${topic}`,
        `Difficulty: ${difficulty === "Mixed" ? "Intermediate" : difficulty}`,
        `Task: Generate ${typeLabels[questionType as keyof typeof typeLabels]}.`,
        avoidPrompts.length > 0
          ? `Do NOT repeat or closely paraphrase any of these existing questions:\n${avoidPrompts
              .map((p: string, i: number) => `${i + 1}. ${p}`)
              .join("\n")}`
          : "",
      ]
        .filter(Boolean)
        .join("\n\n");

      const ai = getGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction:
              "You are a senior curriculum designer creating a single replacement assessment question. Return valid JSON matching the schema.",
            responseMimeType: "application/json",
            responseSchema: schemaMap[questionType as keyof typeof schemaMap],
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        })
      );

      const rawText = (response.text ?? "").trim();
      if (!rawText) {
        return res
          .status(502)
          .json({ error: "Model returned an empty response." });
      }

      return res.json(JSON.parse(rawText));
    } catch (err) {
      const formatted = formatApiError(err);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post("/api/evaluate", async (req: Request, res: Response) => {
    try {
      const body = req.body ?? {};
      const questionType = body.questionType;
      const questionPrompt =
        typeof body.questionPrompt === "string"
          ? body.questionPrompt.trim()
          : "";
      const referenceAnswer =
        typeof body.referenceAnswer === "string"
          ? body.referenceAnswer.trim()
          : "";
      const userAnswer =
        typeof body.userAnswer === "string" ? body.userAnswer.trim() : "";
      const rubricPoints = Array.isArray(body.rubricPoints)
        ? body.rubricPoints.filter((p: unknown): p is string => typeof p === "string")
        : [];
      const maxScore = clampInt(body.maxScore, 1, 20, 5);
      const language =
        typeof body.language === "string" ? body.language.trim() : "";

      if (!questionPrompt || !userAnswer) {
        return res.status(400).json({
          error: "Please write an answer before requesting evaluation.",
        });
      }

      const ai = getGeminiClient();
      const prompt = [
        `Evaluate the following student submission fairly and rigorously.`,
        `Question Type: ${questionType === "coding" ? `Coding (${language || "General"})` : "Short Answer"}`,
        `Maximum Score: ${maxScore}`,
        ``,
        `Question:`,
        questionPrompt,
        ``,
        `Reference Answer / Solution:`,
        referenceAnswer,
        rubricPoints.length > 0
          ? `\nRubric Key Points:\n${rubricPoints.map((p: string) => `- ${p}`).join("\n")}`
          : "",
        ``,
        `Student Submission:`,
        userAnswer,
      ]
        .filter(Boolean)
        .join("\n");

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction:
              "You are an objective, constructive technical grader. Award fair partial credit when logic is sound, identify concrete bugs or missing concepts, and return structured JSON matching the schema.",
            responseMimeType: "application/json",
            responseSchema: evaluationSchema,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        })
      );

      const rawText = (response.text ?? "").trim();
      if (!rawText) {
        return res
          .status(502)
          .json({ error: "Evaluation returned an empty response." });
      }

      return res.json(JSON.parse(rawText));
    } catch (err) {
      const formatted = formatApiError(err);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`QuestionCraft server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
