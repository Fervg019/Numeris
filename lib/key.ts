export type Answer = {
  part: string | null;
  answer: string;
  notes: string;
  marks: number | null;
};

export type KeyFile = {
  rows: Record<string, Answer[]>;
  explanations: Record<string, string>;
};

/** Sum the marks of consecutive rows that share a part label. */
export function allocation(rows: Answer[]): { part: string; marks: number }[] {
  const out: { part: string; marks: number }[] = [];
  for (const a of rows) {
    if (a.marks == null) continue;
    const part = a.part ?? "·";
    const last = out[out.length - 1];
    if (last && last.part === part) last.marks += a.marks;
    else out.push({ part, marks: a.marks });
  }
  return out;
}
