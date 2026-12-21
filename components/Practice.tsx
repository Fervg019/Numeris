"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import { allocation, type Answer, type KeyFile } from "@/lib/key";
import { progressFor, setRevealed, toggleDone, unlockAt, useProgress } from "@/lib/progress";

export function Practice({
  chapter,
  question,
  index,
  total,
  prev,
  next,
}: {
  chapter: { slug: string; title: string; index: number; paper: 1 | 2 };
  question: { n: string; marks: number; svg: string[] };
  index: number;
  total: number;
  prev: string | null;
  next: string | null;
}) {
  const store = useProgress();
  const [key, setKey] = useState<KeyFile | null>(null);
  const [failed, setFailed] = useState(false);
  const [zoom, setZoom] = useState(1);

  const p = progressFor(store, chapter.slug);
  const done = p.done.length;
  const gate = unlockAt(total);
  const unlocked = done >= gate;
  const isDone = p.done.includes(question.n);
  const revealed = unlocked && p.revealed.includes(question.n);
  const progressPct = total ? ((index + 1) / total) * 100 : 0;

  useEffect(() => {
    setZoom(window.innerWidth <= 760 ? 1.5 : 1);
  }, [question.n]);

  useEffect(() => {
    if (!revealed || key !== null) return;
    let live = true;
    fetch(`/answers/${chapter.slug}.json`)
      .then((res) => {
        if (!res.ok) throw new Error("missing key");
        return res.json() as Promise<KeyFile>;
      })
      .then((file) => {
        if (live) setKey(file);
      })
      .catch(() => {
        if (live) setFailed(true);
      });
    return () => {
      live = false;
    };
  }, [revealed, key, chapter.slug]);

  const answers: Answer[] | null = key ? (key.rows[question.n] ?? []) : null;
  const explanation = key?.explanations[question.n];
  const alloc = answers ? allocation(answers) : [];

  return (
    <div className="shell practice">
      <h1 className="sr-only">
        {chapter.title}: Question {question.n}
      </h1>
      <div className="practice-top">
        <div className="meta">
          <Link href={`/chapter/${chapter.slug}`} className="back">
            ← {chapter.title}
          </Link>
          <span className="sep" />
          <span className="meta-count">
            Paper {chapter.paper} · Question {index + 1} of {total}
            <span className="meta-marks"> · {question.marks} marks</span>
          </span>
          <div className="pbar" aria-hidden>
            <i style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      </div>

      <article className="sheet">
        <div className="sheet-margin">
          <div className="qn">{question.n}</div>
          <div className="marks">
            {question.marks > 0 ? `${question.marks} MK` : "MK n/a"}
          </div>
          <div className="rule" />
          <div className="chapter-ref">
            P{chapter.paper}
            <br />
            {String(chapter.index).padStart(2, "0")}
          </div>
        </div>

        <div className="sheet-main">
          <div className="sheet-tools">
            <span className="label">
              {zoom > 1 ? "Scroll to see all" : "Question sheet"}
            </span>
            <div className="zoom" role="group" aria-label="Zoom the question sheet">
              <button
                type="button"
                onClick={() =>
                  setZoom((z) => Math.max(1, Math.round((z - 0.25) * 100) / 100))
                }
                disabled={zoom <= 1}
                aria-label="Zoom out"
              >
                −
              </button>
              <span aria-live="polite">{Math.round(zoom * 100)}%</span>
              <button
                type="button"
                onClick={() =>
                  setZoom((z) => Math.min(2, Math.round((z + 0.25) * 100) / 100))
                }
                disabled={zoom >= 2}
                aria-label="Zoom in"
              >
                +
              </button>
            </div>
          </div>

          <div className="q-sheets">
            {question.svg.map((svg, i) => (
              <div
                key={i}
                className="q-sheet"
                style={{ "--zoom": zoom } as CSSProperties}
                dangerouslySetInnerHTML={{ __html: svg }}
              />
            ))}
          </div>

          {!unlocked && (
            <div className="scheme-lock">
              <span className="key">
                <Lock />
              </span>
              <div className="lock-copy">
                <b>Answer key locked</b>
                <span>
                  Opens after {gate} completed questions in this chapter.
                </span>
              </div>
              <span className="meter">
                {done}/{gate}
              </span>
            </div>
          )}

          {unlocked && !revealed && (
            <div className="scheme-lock ready">
              <span className="key">
                <Key />
              </span>
              <div className="lock-copy">
                <b>Answer key open</b>
                <span>Try it on paper, then check your working.</span>
              </div>
              <button
                className="btn small"
                onClick={() => setRevealed(chapter.slug, question.n, true)}
              >
                Reveal answer
              </button>
            </div>
          )}

          {revealed && (
            <div className="answer-block">
              <div className="answer-head">
                <span>Answer and working</span>
                <button
                  onClick={() => setRevealed(chapter.slug, question.n, false)}
                >
                  Hide
                </button>
              </div>
              <div className="answer-body">
                {explanation && (
                  <div className="why-box">
                    <b>How to get the marks</b>
                    <p>{explanation}</p>
                  </div>
                )}
                {alloc.length > 1 && (
                  <p className="alloc">
                    <b>Mark allocation</b>
                    {alloc.map((g) => `${g.part} ${g.marks}`).join(" · ")}
                  </p>
                )}
                {failed && (
                  <p className="scheme">
                    The answer key could not be loaded. Check your connection
                    and reload the page.
                  </p>
                )}
                {!failed && answers === null && (
                  <p className="scheme">Loading answer key…</p>
                )}
                {answers !== null && answers.length === 0 && !explanation && (
                  <p className="scheme">
                    No mark scheme was found for this question in the archive.
                  </p>
                )}
                {(answers ?? []).map((a, i) => (
                  <div className="answer-row" key={i}>
                    {(a.answer || a.marks != null) && (
                      <div className="answer-line">
                        <span className="lbl">{a.part ?? "·"}</span>
                        <span className="val">{a.answer || "—"}</span>
                        {a.marks != null && <span className="amk">[{a.marks}]</span>}
                      </div>
                    )}
                    {a.notes && (
                      <details className="why">
                        <summary>Mark scheme note</summary>
                        <p>{a.notes}</p>
                      </details>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="sheet-foot">
            <button
              className={`done-toggle${isDone ? " on" : ""}`}
              onClick={() => toggleDone(chapter.slug, question.n, !isDone)}
              aria-pressed={isDone}
            >
              <span className="box">{isDone ? "✓" : ""}</span>
              {isDone ? "Marked as done" : "Mark as done"}
            </button>

            <div className="practice-nav">
              {prev ? (
                <Link className="btn ghost" href={`/practice/${chapter.slug}/${prev}`}>
                  ← Previous
                </Link>
              ) : (
                <span className="btn ghost disabled">← Previous</span>
              )}
              {next ? (
                <Link className="btn" href={`/practice/${chapter.slug}/${next}`}>
                  Next question →
                </Link>
              ) : (
                <Link className="btn" href={`/chapter/${chapter.slug}`}>
                  Back to chapter
                </Link>
              )}
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}

function Lock() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
      <rect x="4" y="10" width="16" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

function Key() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
      <circle cx="8" cy="8" r="4" />
      <path d="M11 11l8 8M16 16l2-2M19 19l2-2" strokeLinecap="round" />
    </svg>
  );
}
