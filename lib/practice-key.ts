export type PracticeRow = {
  part: string | null;
  answer: string;
  notes: string;
  marks: number | null;
  image?: string;
};

export type QuestionKeyFile = {
  id: string;
  rows: PracticeRow[];
  explanation: string;
};

export type AnswerStep = { kind: "text"; text: string } | { kind: "scheme" };

/** Split an explanation after its mark tags and at line breaks. Text is kept exact. */
export function splitMarkingSteps(text: string): string[] {
  const clean = (text || "").replace(/\r\n?/g, "\n").trim();
  if (!clean) return [];
  return clean
    .split(/\n+|(?<=\[\d+\])\s+(?=\S)/g)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function rowHasContent(row: PracticeRow): boolean {
  return Boolean(
    row.image || (row.answer || "").trim() || (row.notes || "").trim() || row.marks != null
  );
}

/** Worked steps, then one final step for the mark scheme block. */
export function buildSteps(key: Pick<QuestionKeyFile, "rows" | "explanation">): AnswerStep[] {
  const steps: AnswerStep[] = splitMarkingSteps(key.explanation).map((text) => ({
    kind: "text",
    text,
  }));
  if ((key.rows || []).some(rowHasContent)) steps.push({ kind: "scheme" });
  return steps;
}

/**
 * A hint is the first marking step, but only when another step follows.
 * Otherwise the hint would give the whole answer, so the caller shows a safe line.
 */
export function hintFromKey(key: QuestionKeyFile | null): string {
  if (!key) return "";
  const lines = splitMarkingSteps(key.explanation);
  if (lines.length <= 1) return "";
  return lines[0];
}
