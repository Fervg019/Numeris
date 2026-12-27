// Check that every $...$ and $$...$$ snippet in data/original/*.json parses
// with the same KaTeX build the site uses, and that $ signs come in pairs.
//
// Usage: node scripts/check_math.mjs
import fs from "node:fs";
import path from "node:path";
import katex from "katex";

const dir = path.join(process.cwd(), "data", "original");
let checked = 0;
const problems = [];

for (const name of fs.readdirSync(dir).filter((n) => n.endsWith(".json"))) {
  const chapter = JSON.parse(fs.readFileSync(path.join(dir, name), "utf8"));
  const scan = (where, text) => {
    if (typeof text !== "string" || !text) return;
    if (((text.match(/\$/g) || []).length) % 2) problems.push(`${where}: odd number of $ signs`);
    const re = /\$\$([^$]+)\$\$|\$([^$]+)\$/g;
    let match;
    while ((match = re.exec(text))) {
      const display = match[1] !== undefined;
      const tex = display ? match[1] : match[2];
      checked += 1;
      try {
        katex.renderToString(tex, { displayMode: display, throwOnError: true, strict: "ignore" });
      } catch (error) {
        problems.push(`${where}: ${String(error.message).split("\n")[0]} :: ${tex}`);
      }
    }
  };
  for (const q of chapter.questions || []) {
    const tag = `${chapter.slug} Q${q.n}`;
    scan(`${tag} stem`, q.stem);
    scan(`${tag} hint`, q.hint);
    for (const part of q.parts || []) {
      scan(`${tag} ${part.label} prompt`, part.prompt);
      scan(`${tag} ${part.label} answer`, part.answer);
      scan(`${tag} ${part.label} notes`, part.notes || "");
    }
    (q.steps || []).forEach((step, i) => scan(`${tag} step ${i + 1}`, step));
  }
}

if (problems.length) {
  console.log(`${problems.length} maths problem(s):`);
  for (const problem of problems) console.log(" -", problem);
  process.exit(1);
}
console.log(`Checked ${checked} maths snippets with KaTeX: all parsed.`);
