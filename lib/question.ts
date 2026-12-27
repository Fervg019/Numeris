import type { Question } from "./bank";
import { escapeHtml, renderMathHtml } from "./math";

/**
 * Render a text-first question (stem, parts, optional figure) to HTML on the
 * server. Returns null for legacy sheet questions, so the caller can fall back
 * to the old SVG sheets.
 */
export function questionBodyHtml(question: Question): string | null {
  if (question.format !== "text" || !question.parts?.length) return null;
  const chunks: string[] = [];

  if (question.figure?.svg) {
    const alt = escapeHtml(question.figure.alt || `Figure for question ${question.n}`);
    chunks.push(
      `<figure class="q-figure" role="img" aria-label="${alt}">${question.figure.svg}</figure>`
    );
  }
  if (question.stem) {
    chunks.push(`<p class="q-stem">${renderMathHtml(question.stem)}</p>`);
  }
  const parts = question.parts
    .map(
      (part) =>
        `<li class="q-part"><span class="q-part-label">${escapeHtml(part.label)}</span>` +
        `<span class="q-part-prompt">${renderMathHtml(part.prompt)}</span>` +
        `<span class="q-part-marks">[${part.marks}]</span></li>`
    )
    .join("");
  chunks.push(`<ol class="q-parts">${parts}</ol>`);
  return chunks.join("");
}
