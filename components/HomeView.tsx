"use client";

import Link from "next/link";
import { useState } from "react";
import { progressFor, UNLOCK_AT, useProgress } from "@/lib/progress";

export type Row = {
  index: number;
  slug: string;
  title: string;
  blurb: string;
  questions: number;
  marks: number;
  schemes: number;
};

export type Book = {
  rows: Row[];
  totals: { chapters: number; questions: number; marks: number; schemes: number };
};

export function HomeView({
  paper1,
  paper2,
  initialPaper = 1,
}: {
  paper1: Book;
  paper2: Book;
  initialPaper?: 1 | 2;
}) {
  const store = useProgress();
  const [paper, setPaper] = useState<1 | 2>(initialPaper);

  const choosePaper = (next: 1 | 2) => {
    setPaper(next);
    window.history.replaceState(null, "", next === 2 ? "/?paper=2" : "/");
  };

  const done = Object.values(store).reduce((s, p) => s + p.done.length, 0);
  const book = paper === 1 ? paper1 : paper2;
  const all = paper1.totals.chapters + paper2.totals.chapters;

  return (
    <>
      <section className="shell hero">
        <div className="hero-grid">
          <div>
            <p className="eyebrow">Cambridge · O Level · Mathematics 4024</p>
            <h1 className="display">
              Paper {paper},
              <br />
              end to <em>end</em>.
            </h1>
            <p className="lede">
              {paper === 1
                ? "Every topical question in the archive, set as a clean exam sheet. Work it on paper, mark it done, and the official scheme opens once the chapter has earned it."
                : "The structured paper, topic by topic: questions printed whole, with the official scheme waiting until you have finished enough of them."}
            </p>
            <div className="hero-actions">
              <Link className="btn" href={`/chapter/${book.rows[0]?.slug ?? ""}`}>
                Start at chapter 01
              </Link>
              <a className="btn ghost" href="#papers">
                Browse all chapters
              </a>
            </div>
          </div>

          <dl className="hero-meta">
            <div>
              <dt>Chapters</dt>
              <dd>{book.totals.chapters}</dd>
            </div>
            <div>
              <dt>Questions set</dt>
              <dd>{book.totals.questions}</dd>
            </div>
            <div>
              <dt>Marks available</dt>
              <dd>{book.totals.marks.toLocaleString("en-GB")}</dd>
            </div>
            <div>
              <dt>Schemes transcribed</dt>
              <dd>
                {book.totals.schemes}
                <span className="muted"> / {book.totals.questions}</span>
              </dd>
            </div>
            <div>
              <dt>Marked done</dt>
              <dd>{done}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="shell" id="papers">
        <div className="papers">
          <button
            type="button"
            aria-pressed={paper === 1}
            onClick={() => choosePaper(1)}
          >
            Paper 1
          </button>
          <button
            type="button"
            aria-pressed={paper === 2}
            onClick={() => choosePaper(2)}
          >
            Paper 2
          </button>
          <span className="papers-note">
            {book.rows.length} chapters · {book.totals.questions} questions
          </span>
        </div>

        <div className="ledger-head">
          <span>No.</span>
          <span>Chapter</span>
          <span className="right">Questions</span>
          <span className="right">State</span>
        </div>
        <div className="ledger">
          {book.rows.map((r) => {
            const p = progressFor(store, r.slug);
            const state =
              p.done.length >= r.questions
                ? "Complete"
                : p.done.length > 0
                  ? `${p.done.length} of ${r.questions}`
                  : "Open";
            return (
              <Link key={r.slug} href={`/chapter/${r.slug}`} className="row ready">
                <span className="no">{String(r.index).padStart(2, "0")}</span>
                <span className="name">
                  {r.title}
                  <small>{r.blurb}</small>
                </span>
                <span className="qcount">
                  {r.questions} q · {r.marks} marks
                </span>
                <span className="state">{state}</span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="shell section-gap" id="method">
        <h2 className="sect">How a chapter works</h2>
        <div className="steps">
          {[
            [
              "01",
              "Read the sheet",
              "The question is set exactly as Cambridge printed it — type, diagrams and answer spaces — redrawn as vector, not scanned.",
            ],
            [
              "02",
              "Work it on paper",
              "No answer boxes, no hints, no difficulty labels. Write a full attempt, then tick the question off.",
            ],
            [
              "03",
              "Unlock the scheme",
              `Once ${UNLOCK_AT} questions in a chapter are marked done — or every question, in a chapter with fewer than ${UNLOCK_AT} — the answer key opens: answers, the scheme's own notes, and the reasoning behind each mark.`,
            ],
          ].map(([n, t, d]) => (
            <div key={n} className="step">
              <span className="mono accent">{n}</span>
              <h3>{t}</h3>
              <p>{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="shell section-gap">
        <h2 className="sect">Four levels, one library</h2>
        <p className="lede" style={{ marginTop: 12 }}>
          The switch in the header changes the whole surface of the app: paper
          and ink for 4024, indigo for 4037, graphite for 9709, night for 9231.
          Only the O Level bank is set so far.
        </p>
        <div className="levels-rail">
          {[
            ["o", "O Level Mathematics", "4024", `Live — ${all} chapters, two papers`],
            ["add", "Additional Mathematics", "4037", "Theme preview"],
            ["a", "A Level Mathematics", "9709", "Theme preview"],
            ["f", "Further Mathematics", "9231", "Theme preview"],
          ].map(([id, name, code, state]) => (
            <div key={id} className="level-card" data-level={id}>
              <span className="mono">{code}</span>
              <b>{name}</b>
              <span className="mono faint">{state}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
