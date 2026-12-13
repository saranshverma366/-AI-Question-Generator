import type {
  CodingQuestion,
  McqQuestion,
  QuestionSet,
  ShortAnswerQuestion,
} from "../types";

const OPTION_LETTERS = ["A", "B", "C", "D", "E", "F"];

export function formatMcqAsText(q: McqQuestion, index: number, includeAnswer = true): string {
  const lines = [
    `${index}. ${q.question}`,
    ...q.options.map((opt, idx) => `   ${OPTION_LETTERS[idx] ?? idx + 1}. ${opt}`),
  ];
  if (includeAnswer) {
    lines.push(
      `   Answer: ${OPTION_LETTERS[q.correctIndex] ?? q.correctIndex + 1}`,
      `   Explanation: ${q.explanation}`
    );
  }
  return lines.join("\n");
}

export function formatCodingAsText(q: CodingQuestion, index: number, includeAnswer = true): string {
  const lines = [
    `${index}. ${q.title} (${q.language} — ${q.difficulty})`,
    q.prompt,
    "",
    "Constraints:",
    ...q.constraints.map((c) => `- ${c}`),
    "",
    "Examples:",
    ...q.examples.map(
      (ex, i) =>
        `Example ${i + 1}:\n  Input: ${ex.input}\n  Output: ${ex.output}\n  Explanation: ${ex.explanation}`
    ),
    "",
    `Starter Code (${q.language}):`,
    "```" + q.language.toLowerCase(),
    q.starterCode,
    "```",
  ];
  if (includeAnswer) {
    lines.push(
      "",
      "Reference Solution:",
      "```" + q.language.toLowerCase(),
      q.solutionCode,
      "```",
      `Approach: ${q.solutionExplanation}`,
      `Time Complexity: ${q.timeComplexity}`,
      `Space Complexity: ${q.spaceComplexity}`
    );
  }
  return lines.join("\n");
}

export function formatShortAnswerAsText(
  q: ShortAnswerQuestion,
  index: number,
  includeAnswer = true
): string {
  const lines = [`${index}. ${q.question} (${q.suggestedPoints} pts)`];
  if (includeAnswer) {
    lines.push(
      `Model Answer: ${q.modelAnswer}`,
      "Grading Rubric Key Points:",
      ...q.keyPoints.map((kp) => `- ${kp}`)
    );
  }
  return lines.join("\n");
}

export function formatQuestionSetAsMarkdown(
  set: QuestionSet,
  includeAnswers = true
): string {
  const sections: string[] = [
    `# ${set.title}`,
    "",
    set.topicSummary ? `${set.topicSummary}\n` : "",
    `Difficulty: ${set.config.difficulty} · Total Questions: ${
      set.mcqs.length + set.codingQuestions.length + set.shortAnswerQuestions.length
    }`,
    "",
  ];

  let counter = 1;

  if (set.mcqs.length > 0) {
    sections.push("## Multiple-Choice Questions", "");
    for (const q of set.mcqs) {
      sections.push(formatMcqAsText(q, counter++, includeAnswers), "");
    }
  }

  if (set.codingQuestions.length > 0) {
    sections.push("## Coding Questions", "");
    for (const q of set.codingQuestions) {
      sections.push(formatCodingAsText(q, counter++, includeAnswers), "");
    }
  }

  if (set.shortAnswerQuestions.length > 0) {
    sections.push("## Short-Answer Questions", "");
    for (const q of set.shortAnswerQuestions) {
      sections.push(formatShortAnswerAsText(q, counter++, includeAnswers), "");
    }
  }

  return sections.join("\n").trim() + "\n";
}

export function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function slugifyFilename(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "question-set"
  );
}
