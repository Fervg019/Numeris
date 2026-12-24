"use client";

import Link from "next/link";
import { progressFor, unlockAt, useProgress } from "@/lib/progress";
import { CountUp } from "./CountUp";

type Item = { id: string; n: string; marks: number };

export function ChapterView({
  chapter,
}: {
  chapter: {
    slug: string;
    title: string;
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
  const total = chapter.questions.length;
  const gate = unlockAt(total);
  const unlocked = done >= gate;
  const firstUndone = chapter.questions.findIndex((q) => !p.done.includes(q.n));
  const start = firstUndone === -1 ? 0 : firstUndone;

  return (
    <>
      <header className="shell chapter-head">
        <div className="kicker">
          <Link href={`/bank?paper=${chapter.paper}#papers`} className="kicker-link">
            ← Paper {chapter.paper} chapters
          </Link>
          <span className="mono faint">
            Chapter {String(chapter.index).padStart(2, "0")}
          </span>
        </div>
        <div className="chapter-title">
          <h1>{chapter.title}</h1>
          <div className="chapter-count">
            <b>{total}</b>
            <span>questions</span>
            <b>{chapter.marks}</b>
            <span>marks</span>
          </div>
        </div>
        <p className="sub">{chapter.blurb}</p>
      </header>

      <div className="shell chapter-body">
        <div className="chapter-list">
          <div className="qlist">
            {chapter.questions.map((q) => {
              const isDone = p.done.includes(q.n);
              return (
                <Link
                  key={q.n}
                  href={`/q/${q.id}`}
                  className={`qitem${isDone ? " is-done" : ""}`}
                >
                  <span className="qtitle">Question {q.n}</span>
                  <span className="qmeta">
                    {isDone && <i className="tick">Done</i>}
                    <span className="qm">
                      {q.marks > 0 ? `${q.marks} marks` : "marks n/a"}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        <aside className="chapter-aside">
          <div className="stat-box">
            <div className="k">Progress</div>
            <div className="v">
              <CountUp id={`chapter-${chapter.slug}-done`} value={done} />
              <span className="muted"> / {total}</span>
            </div>
            <div className="bar">
              <i
                style={{
                  width: `${total ? (done / total) * 100 : 0}%`,
                }}
              />
            </div>
            <Link
              className="btn"
              style={{ width: "100%", marginTop: 14 }}
              href={`/q/${chapter.questions[start].id}`}
            >
              {done === 0
                ? "Start question 1"
                : done === total
                  ? "Review from the start"
                  : "Continue where you stopped"}
            </Link>
          </div>

          <div className={`stat-box key-box${unlocked ? " open" : ""}`}>
            <div className="k">Answer key</div>
            {unlocked ? (
              <>
                <p>All {total} answers and mark notes for this chapter.</p>
                <Link
                  className="btn ghost"
                  style={{ width: "100%", marginTop: 14 }}
                  href={`/chapter/${chapter.slug}/answers`}
                >
                  Open the answer key
                </Link>
              </>
            ) : (
              <>
                <p>Locked until {gate} questions are marked done.</p>
                <div className="meter">
                  {done}/{gate} done
                </div>
              </>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
