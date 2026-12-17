"use client";

import Link from "next/link";
import { progressFor, unlockAt, useProgress } from "@/lib/progress";

type Answer = {
  part: string | null;
  answer: string;
  notes: string;
  marks: number | null;
  image?: string;
};

type Q = { n: string; marks: number; answers: Answer[] };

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

  const p = progressFor(store, chapter.slug);
  const done = p.done.length;
  const gate = unlockAt(chapter.questions.length);
  const unlocked = done >= gate;
  const schemeRows = chapter.questions.reduce((s, q) => s + q.answers.length, 0);

  if (!unlocked) {
    return (
      <section className="shell lockpage">
        <p className="eyebrow">Answer key · {chapter.title}</p>
        <h1 className="display small">
          Still <em>locked</em>.
        </h1>
        <p className="lede">
          You have marked {done} of {gate} questions done in this chapter. The key
          opens once {gate === 1 ? "the first is" : `the ${ordinal(gate)} is`}{" "}
          finished — enough work that checking it means something.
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
          <span className="mono faint">
            Answer key · Paper {chapter.paper} · Chapter {String(chapter.index).padStart(2, "0")}
          </span>
        </div>
        <div className="chapter-title">
          <h1>{chapter.title}</h1>
          <div className="chapter-count">
            <b>{chapter.questions.length}</b>
            <span>questions</span>
            <b>{schemeRows}</b>
            <span>scheme rows</span>
          </div>
        </div>
        <p className="sub">
          Answers as printed in the archive’s mark scheme. Open a note to see how
          the mark is earned.
        </p>
      </header>

      <section className="shell key-list">
        {chapter.questions.map((q, i) => (
          <article className="key-row" key={q.n}>
            <div className="key-no">
              <b>{String(i + 1).padStart(2, "0")}</b>
              <span>{q.marks > 0 ? `${q.marks} marks` : "marks n/a"}</span>
            </div>
            <div className="key-body">
              <div className="key-head">
                <Link href={`/practice/${chapter.slug}/${q.n}`}>
                  Question {q.n} →
                </Link>
              </div>
              {q.answers.length === 0 && (
                <p className="scheme">No scheme row was transcribed for this question.</p>
              )}
              {q.answers.map((a, j) => (
                <div className="key-answer" key={j}>
                  {(a.part || a.answer || a.marks != null) && (
                    <>
                      <span className="lbl">{a.part ?? "·"}</span>
                      {(a.answer || !a.image) && (
                        <span className="val">{a.answer || "—"}</span>
                      )}
                      {a.marks != null && <span className="amk">[{a.marks}]</span>}
                    </>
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
                      <summary>Explanation</summary>
                      <p>{a.notes}</p>
                    </details>
                  )}
                </div>
              ))}
            </div>
          </article>
        ))}
      </section>
    </>
  );
}

function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
