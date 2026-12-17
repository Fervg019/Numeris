"use client";

import Link from "next/link";
import { progressFor, unlockAt, useProgress } from "@/lib/progress";

type Item = { n: string; marks: number; text: string; scheme: boolean };

/** A chapter-list hint: only complete sentences, never an answer line or a
 *  fragment that ends on an equals sign. */
function preview(text: string) {
  let t = (text || "").replace(/\s*\[\d+\]\s*…?$/, "").replace(/\s*…$/, "");
  t = t.replace(/\s+/g, " ").trim();
  if (t.length < 14) return "";
  if (/^Answer\b/i.test(t)) return "";
  if (!/^[A-Z(]/.test(t)) return "";
  if (!/[.!?]$/.test(t)) return "";
  if (/[=+\-]\s*\.$/.test(t)) return "";
  return t;
}

export function ChapterView({
  chapter,
}: {
  chapter: {
    slug: string;
    title: string;
    folder: string;
    index: number;
    paper: 1 | 2;
    blurb: string;
    marks: number;
    questions: Item[];
  };
}) {
  const store = useProgress();

  const p = progressFor(store, chapter.slug);
  const done = p.done.length;
  const gate = unlockAt(chapter.questions.length);
  const unlocked = done >= gate;
  const firstUndone = chapter.questions.findIndex((q) => !p.done.includes(q.n));
  const start = firstUndone === -1 ? 0 : firstUndone;

  return (
    <>
      <header className="shell chapter-head">
        <div className="kicker">
          <span className="mono faint">Paper {chapter.paper} · Chapter {String(chapter.index).padStart(2, "0")}</span>
          <span className="mono faint">Source · {chapter.folder}</span>
        </div>
        <div className="chapter-title">
          <h1>{chapter.title}</h1>
          <div className="chapter-count">
            <b>{chapter.questions.length}</b>
            <span>questions</span>
            <b>{chapter.marks}</b>
            <span>marks</span>
          </div>
        </div>
        <p className="sub">{chapter.blurb}</p>
      </header>

      <div className="shell chapter-body">
        <div>
          <div className="qlist">
            {chapter.questions.map((q, i) => {
              const isDone = p.done.includes(q.n);
              return (
                <Link
                  key={q.n}
                  href={`/practice/${chapter.slug}/${q.n}`}
                  className={`qitem${isDone ? " is-done" : ""}`}
                >
                  <span className="qn">{String(i + 1).padStart(2, "0")}</span>
                  <span className="qt">
                    <span className="qnum">Question {q.n}</span>
                    {preview(q.text)}
                  </span>
                  <span className="qm">
                    {isDone && <i className="tick">done</i>}
                    {q.marks > 0 ? `${q.marks} marks` : "marks n/a"}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        <aside className="chapter-aside">
          <div className="stat-box">
            <div className="k">Begin</div>
            <p>
              Questions open one at a time. Work each one before you tick it off
              — the scheme counts only the questions you finish.
            </p>
            <Link
              className="btn"
              style={{ width: "100%", marginTop: 14 }}
              href={`/practice/${chapter.slug}/${chapter.questions[start].n}`}
            >
              {done === 0
                ? "Open question 1"
                : done === chapter.questions.length
                  ? "Review from the start"
                  : "Continue where you stopped"}
            </Link>
          </div>

          <div className="stat-box">
            <div className="k">Progress</div>
            <div className="v">
              {done}
              <span className="muted"> / {chapter.questions.length}</span>
            </div>
            <div className="bar">
              <i
                style={{
                  width: `${chapter.questions.length ? (done / chapter.questions.length) * 100 : 0}%`,
                }}
              />
            </div>
            <p>
              {unlocked
                ? "The answer key for this chapter is open."
                : `${gate - done} more question${gate - done === 1 ? "" : "s"} before the answer key opens.`}
            </p>
          </div>

          <div className={`stat-box key-box${unlocked ? " open" : ""}`}>
            <div className="k">Answer key</div>
            {unlocked ? (
              <>
                <p>All {chapter.questions.length} answers and their scheme notes.</p>
                <Link
                  className="btn ghost"
                  style={{ width: "100%", marginTop: 14 }}
                  href={`/chapter/${chapter.slug}/answers`}
                >
                  Open the key
                </Link>
              </>
            ) : (
              <>
                <p>
                  Locked. Opens after {gate} completed questions; individual
                  questions also reveal once the key is open.
                </p>
                <div className="meter">
                  {done}/{gate}
                </div>
              </>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
