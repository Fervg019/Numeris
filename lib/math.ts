import katex from "katex";

/** Turn text with $...$ (inline) and $$...$$ (display) maths into safe HTML. */

const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;" };

export function escapeHtml(text: string): string {
  return text.replace(/[&<>]/g, (ch) => ESCAPES[ch]);
}

function render(tex: string, displayMode: boolean): string {
  return katex.renderToString(tex, {
    displayMode,
    throwOnError: false,
    strict: "ignore",
    trust: false,
  });
}

export function renderMathHtml(text: string): string {
  if (!text) return "";
  const out: string[] = [];
  let i = 0;
  let plainStart = 0;
  while (i < text.length) {
    if (text[i] === "$") {
      const display = text[i + 1] === "$";
      const open = display ? "$$" : "$";
      const close = display ? "$$" : "$";
      const start = i + open.length;
      const end = text.indexOf(close, start);
      if (end > start && text.slice(start, end).trim() !== "") {
        out.push(escapeHtml(text.slice(plainStart, i)).replace(/\n/g, "<br/>"));
        out.push(render(text.slice(start, end), display));
        i = end + close.length;
        plainStart = i;
        continue;
      }
    }
    i += 1;
  }
  out.push(escapeHtml(text.slice(plainStart)).replace(/\n/g, "<br/>"));
  return out.join("");
}
