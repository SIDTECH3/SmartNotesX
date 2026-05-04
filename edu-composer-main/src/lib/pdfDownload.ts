import { apiRequest, getErrorMessage } from "@/lib/api";

function safeFilename(name: string): string {
  return name.replace(/[/\\?%*:|"<>]/g, "-").slice(0, 80) || "export";
}

export async function downloadPdfFile(title: string, body: string, suggestedBaseName?: string): Promise<void> {
  const res = await apiRequest("/export/pdf", {
    method: "POST",
    body: JSON.stringify({ title, body }),
  });

  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as unknown;
    throw new Error(getErrorMessage(err, "Could not create PDF"));
  }

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${safeFilename(suggestedBaseName || title || "document")}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export type BankQuestionLike = {
  question?: string;
  subject?: string;
  difficulty?: string;
};

export function formatQuestionsForPdf(universityOrQuery: string, questions: BankQuestionLike[]): string {
  let text = `${universityOrQuery}\n\n`;
  questions.forEach((q, i) => {
    text += `${i + 1}. ${q.question || ""}\n`;
    if (q.subject) text += `   Subject: ${q.subject}\n`;
    if (q.difficulty) text += `   Difficulty: ${q.difficulty}\n`;
    text += "\n";
  });
  return text.trim();
}

export type McqLike = {
  question?: string;
  options?: string[];
  correctAnswer?: string;
  explanation?: string;
};

export function formatAssignmentForPdf(
  title: string,
  topic: string,
  instructions: string,
  questions: McqLike[],
): string {
  let text = `${title}\n\nTopic: ${topic}\n`;
  if (instructions) text += `\nInstructions: ${instructions}\n`;
  text += "\n";
  questions.forEach((q, i) => {
    text += `${i + 1}. ${q.question || ""}\n`;
    (q.options || []).forEach((o) => {
      text += `   ${o}\n`;
    });
    if (q.correctAnswer) text += `   Correct: ${q.correctAnswer}\n`;
    if (q.explanation) text += `   Explanation: ${q.explanation}\n`;
    text += "\n";
  });
  return text.trim();
}
