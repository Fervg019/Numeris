"use client";

import Link from "next/link";
import { progressFor, setRevealed, toggleDone, unlockAt, useProgress } from "@/lib/progress";

type Answer = {
  part: string | null;
  answer: string;
  notes: string;
  marks: number | null;
  image?: string;
};

export function Practice({
  chapter,
  question,
  index,
  total,
  prev,
  next,
}: {
  chapter: { slug: string; title: string; index: number; paper: 1 | 2 };
  question: { n: string; marks: number; svg: string[]; answers: Answer[] };
  index: number;
  total: number;
  prev: string | null;
  next: string | null;
}) {
  const store = useProgress();

  const p = progressFor(store, chapter.slug);
  const done = p.done.length;
  const gate = unlockAt(total);
  const unlocked = done >= gate;
  const isDone = p.done.includes(question.n);
  const revealed = unlocked && p.revealed.includes(question.n);

  return (
    <div className="shell practice">
      <div className="practice-top">
        <div className="meta">
          <Link href={`/chapter/${chapter.slug}`} className="back">
            ← {chapter.title}
          </Link>
          <span className="sep" />
          <span>
            Paper {chapter.paper} · Question {index + 1} of {total}
          </span>
          <div className="pbar" aria-hidden>
            {Array.from({ length: total }, (_, i) => (
              <i key={i} className={i === index ? "now" : ""} />
            ))}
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
          <div className="q-sheets">
            {question.svg.map((svg, i) => (
              <div
                key={i}
                className="q-sheet"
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
                <b>Mark scheme locked</b>
                <span>
                  The answer key for this chapter opens after {gate} completed
                  questions.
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
                <span>Check it only after a full attempt on paper.</span>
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
                <span>Answer & mark scheme</span>
                <button
                  onClick={() => setRevealed(chapter.slug, question.n, false)}
                >
                  Hide
                </button>
              </div>
              <div className="answer-body">
                {question.answers.length === 0 && (
                  <p className="scheme">
                    No scheme row was transcribed for this question in the
                    archive.
                  </p>
                )}
                {question.answers.map((a, i) => (
                  <div className="answer-row" key={i}>
                    {(a.part || a.answer || a.marks != null) && (
                      <div className="answer-line">
                        <span className="lbl">{a.part ?? "·"}</span>
                        {(a.answer || !a.image) && (
                          <span className="val">{a.answer || "—"}</span>
                        )}
                        {a.marks != null && <span className="amk">[{a.marks}]</span>}
                      </div>
                    )}
                    {a.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        className="scheme-img"
                        src={a.image}
                        alt={`Mark scheme image${a.part ? ` for part ${a.part}` : ""}`}
                        loading="lazy"
                        decoding="async"
                      />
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
              {isDone ? "Marked as done" : "I have done this question"}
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
                  Finish the chapter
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
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
      <rect x="4" y="10" width="16" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

function Key() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
      <circle cx="8" cy="8" r="4" />
      <path d="M11 11l8 8M16 16l2-2M19 19l2-2" strokeLinecap="round" />
    </svg>
  );
}
