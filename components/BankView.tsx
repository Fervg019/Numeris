"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { progressFor, useProgress } from "@/lib/progress";
import { CountUp } from "./CountUp";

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

function subscribeUrl(callback: () => void) {
  window.addEventListener("popstate", callback);
  return () => window.removeEventListener("popstate", callback);
}

function paperFromUrl(): 1 | 2 {
  return new URLSearchParams(window.location.search).get("paper") === "2" ? 2 : 1;
}

export function BankView({
  paper1,
  paper2,
}: {
  paper1: Book;
  paper2: Book;
}) {
  const store = useProgress();
  const paper = useSyncExternalStore(subscribeUrl, paperFromUrl, () => 1 as const);

  const choosePaper = (next: 1 | 2) => (event: React.MouseEvent) => {
    event.preventDefault();
    if (next === paper) return;
    window.history.pushState(
      null,
      "",
      next === 2 ? "/bank?paper=2#papers" : "/bank#papers"
    );
    window.dispatchEvent(new PopStateEvent("popstate"));
  };

  const book = paper === 1 ? paper1 : paper2;
  const completed = book.rows.reduce(
    (sum, row) => sum + progressFor(store, row.slug).done.length,
    0
  );

  return (
    <>
      <section className="shell bank-head">
        <p className="eyebrow">Question bank · Cambridge 4024</p>
        <div className="bank-intro">
          <h1 className="display small">
            Choose a <em>chapter</em>.
          </h1>
          <p className="lede">
            Work through topics in your own order. Each chapter holds clean
            exam sheets and its answer key.
          </p>
        </div>
        <dl className="bank-stats">
          <div>
            <dt>Chapters</dt>
            <dd>
              <CountUp id="bank-chapters" value={book.totals.chapters} />
            </dd>
          </div>
          <div>
            <dt>Questions</dt>
            <dd>
              <CountUp id="bank-questions" value={book.totals.questions} />
            </dd>
          </div>
          <div>
            <dt>Marks</dt>
            <dd>
              <CountUp id="bank-marks" value={book.totals.marks} />
            </dd>
          </div>
          <div>
            <dt>Completed</dt>
            <dd>
              <CountUp id="bank-completed" value={completed} />
              <span className="muted"> / {book.totals.questions}</span>
            </dd>
          </div>
        </dl>
      </section>

      <section className="shell bank-list" id="papers">
        <div className="papers">
          <Link
            href="/bank#papers"
            aria-current={paper === 1 ? "page" : undefined}
            onClick={choosePaper(1)}
          >
            Paper 1
          </Link>
          <Link
            href="/bank?paper=2#papers"
            aria-current={paper === 2 ? "page" : undefined}
            onClick={choosePaper(2)}
          >
            Paper 2
          </Link>
          <span className="papers-note">
            {book.rows.length} chapters · {book.totals.questions} questions
          </span>
        </div>

        <div className="ledger-head">
          <span>No.</span>
          <span>Chapter</span>
          <span className="right">Questions</span>
          <span className="right">Progress</span>
        </div>
        <div className="ledger">
          {book.rows.map((r) => {
            const p = progressFor(store, r.slug);
            const doneCount = p.done.length;
            const state =
              doneCount >= r.questions
                ? "Complete"
                : doneCount > 0
                  ? `${doneCount} of ${r.questions}`
                  : "Not started";
            const pct = r.questions
              ? Math.round((doneCount / r.questions) * 100)
              : 0;
            return (
              <Link key={r.slug} href={`/chapter/${r.slug}`} prefetch={false} className="row ready">
                <span className="no">{String(r.index).padStart(2, "0")}</span>
                <span className="name">
                  {r.title}
                  <small>{r.blurb}</small>
                </span>
                <span className="qcount">
                  {r.questions} questions · {r.marks} marks
                </span>
                <span className="state">
                  <span className="state-text">{state}</span>
                  <span className="state-bar" aria-hidden>
                    <i style={{ width: `${pct}%` }} />
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </>
  );
}
