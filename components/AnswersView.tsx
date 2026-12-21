"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { allocation, type KeyFile } from "@/lib/key";
import { progressFor, unlockAt, useProgress } from "@/lib/progress";

type Q = { n: string; marks: number };

export function AnswersView({
  chapter,
}: {
  chapter: {
    slug: string;
    title: string;
    index: number;
    paper: 1 | 2;
    questions: Q[];
  };
}) {
  const store = useProgress();
  const [key, setKey] = useState<KeyFile | null>(null);
  const [failed, setFailed] = useState(false);

  const p = progressFor(store, chapter.slug);
  const done = p.done.length;
  const gate = unlockAt(chapter.questions.length);
  const unlocked = done >= gate;

  useEffect(() => {
    if (!unlocked || key !== null) return;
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
  }, [unlocked, key, chapter.slug]);

  if (!unlocked) {
    return (
      <section className="shell lockpage">
        <p className="eyebrow">Answer key · {chapter.title}</p>
        <h1 className="display small">
          Still <em>locked</em>.
        </h1>
        <p className="lede">
          You have marked {done} of {gate} questions as done in this chapter.
          The answer key opens once{" "}
          {gate === 1
            ? "the first question is marked done"
            : `${gate} questions are marked done`}
          .
        </p>
        <div className="lock-meter">
          {Array.from({ length: gate }, (_, i) => (
            <i key={i} className={i < done ? "on" : ""} />
          ))}
        </div>
        <div className="hero-actions">
          <Link className="btn" href={`/chapter/${chapter.slug}`}>
            Back to the chapter
          </Link>
        </div>
      </section>
    );
  }

  return (
    <>
      <header className="shell chapter-head">
        <div className="kicker">
          <Link href={`/chapter/${chapter.slug}`} className="kicker-link">
            ← Back to chapter
          </Link>
          <span className="mono faint">
            Answer key · Paper {chapter.paper} · Chapter{" "}
            {String(chapter.index).padStart(2, "0")}
          </span>
        </div>
        <div className="chapter-title">
          <h1>{chapter.title}</h1>
          <div className="chapter-count">
            <b>{chapter.questions.length}</b>
            <span>questions</span>
          </div>
        </div>
        <p className="sub">
          Worked solutions that show how each mark is earned.
        </p>
      </header>

      <section className="shell key-list">
        {failed && (
          <p className="scheme">
            The answer key could not be loaded. Check your connection and reload
            the page.
          </p>
        )}
        {!failed && key === null && (
          <p className="scheme">Loading the answer key…</p>
        )}
        {key !== null &&
          chapter.questions.map((q, i) => {
            const answers = key.rows[q.n] ?? [];
            const explanation = key.explanations[q.n];
            const alloc = allocation(answers);
            return (
              <details className="key-row" key={q.n} id={`q-${q.n}`}>
                <summary className="key-summary">
                  <span className="key-no">
                    <b>{String(i + 1).padStart(2, "0")}</b>
                    <span>{q.marks > 0 ? `${q.marks} marks` : "marks n/a"}</span>
                  </span>
                  <span className="key-title">Question {q.n}</span>
                  <span className="key-toggle">
                    <span className="when-closed">Show answer</span>
                    <span className="when-open">Hide answer</span>
                  </span>
                </summary>
                <div className="key-body">
                  <div className="key-head">
                    <Link href={`/practice/${chapter.slug}/${q.n}`}>
                      Open question {q.n} →
                    </Link>
                  </div>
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
                  {answers.length === 0 && !explanation && (
                    <p className="scheme">
                      No mark scheme was found for this question in the archive.
                    </p>
                  )}
                  {answers.map((a, j) => (
                    <div className="key-answer" key={j}>
                      {(a.answer || a.marks != null) && (
                        <>
                          <span className="lbl">{a.part ?? "·"}</span>
                          <span className="val">{a.answer || "—"}</span>
                          {a.marks != null && <span className="amk">[{a.marks}]</span>}
                        </>
                      )}
                      {a.notes && (
                        <details className="why">
                          <summary>Explanation</summary>
                          <p>{a.notes}</p>
                        </details>
                      )}
                    </div>
                  ))}
                </div>
              </details>
            );
          })}
      </section>
    </>
  );
}
