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
  /** Authored hint for text questions. Falls back to the first step for legacy keys. */
  hint?: string;
  /** Authored worked steps for text questions. */
  steps?: string[];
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
export function buildSteps(
  key: Pick<QuestionKeyFile, "rows" | "explanation" | "steps">
): AnswerStep[] {
  const own = (key.steps || []).map((step) => step.trim()).filter(Boolean);
  const lines = own.length > 0 ? own : splitMarkingSteps(key.explanation);
  const steps: AnswerStep[] = lines.map((text) => ({
    kind: "text",
    text,
  }));
  if ((key.rows || []).some(rowHasContent)) steps.push({ kind: "scheme" });
  return steps;
}

/**
 * A hint is the authored hint when there is one. Legacy keys use the first
 * marking step, but only when another step follows.
 */
export function hintFromKey(key: QuestionKeyFile | null): string {
  if (!key) return "";
  const own = (key.hint || "").trim();
  if (own) return own;
  const lines = splitMarkingSteps(key.explanation);
  if (lines.length <= 1) return "";
  return lines[0];
}
