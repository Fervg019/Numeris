"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  isMistake,
  OUTCOME_LABEL,
  usePracticeProgress,
  type Outcome,
} from "@/lib/practice-progress";
import { ResetProgress } from "./ResetProgress";
import { ShareProgress } from "./ShareProgress";

export type MistakesChapter = {
  slug: string;
  title: string;
  paper: 1 | 2;
  questions: { id: string; n: string; marks: number }[];
};

type MistakeItem = {
  id: string;
  n: string;
  marks: number;
  outcome: Outcome;
};

function subscribeNothing() {
  return () => {};
}

/* The saved marks live in localStorage, so the list appears after hydration. */
export function MistakesView({ chapters }: { chapters: MistakesChapter[] }) {
  const store = usePracticeProgress();
  const hydrated = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false
  );
  const [showLoading, setShowLoading] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setShowLoading(true), 300);
    return () => window.clearTimeout(timer);
  }, []);

  const groups = chapters
    .map((chapter) => {
      const items: MistakeItem[] = [];
      for (const q of chapter.questions) {
        const outcome = store.results[q.id]?.outcome;
        if (outcome && isMistake(outcome)) {
          items.push({ ...q, outcome });
        }
      }
      return { chapter, items };
    })
    .filter((group) => group.items.length > 0);

  const total = groups.reduce((sum, group) => sum + group.items.length, 0);

  return (
    <section className="shell mistakes-body">
      {!hydrated && showLoading && (
        <p className="mistakes-status">Loading your retry list…</p>
      )}

      {hydrated && total === 0 && (
        <div className="mistakes-empty" role="status">
          <p>
            No mistakes saved yet. Mark a question Partly or Missed in practice,
            and it will wait here for a retry.
          </p>
          <Link className="btn small" href="/bank">
            Open the question bank
          </Link>
        </div>
      )}

      {hydrated && total > 0 && (
        <>
          <p className="mistakes-status" role="status" aria-live="polite">
            {total} {total === 1 ? "question" : "questions"} to retry in{" "}
            {groups.length} {groups.length === 1 ? "chapter" : "chapters"}.
          </p>

          {groups.map(({ chapter, items }) => (
            <section
              key={chapter.slug}
              className="mistakes-group"
              aria-labelledby={`mistakes-${chapter.slug}`}
            >
              <div className="mistakes-group-head">
                <h2 id={`mistakes-${chapter.slug}`}>{chapter.title}</h2>
                <span className="mistakes-group-meta">
                  Paper {chapter.paper} · {items.length} to retry
                </span>
              </div>
              <div className="qlist">
                {items.map((item) => (
                  <Link
                    key={item.id}
                    href={`/q/${item.id}`}
                    prefetch={false}
                    className="qitem mistakes-item"
                  >
                    <span className="mistakes-left">
                      <span className="qtitle">Question {item.n}</span>
                      <span className={`mistakes-badge is-${item.outcome}`}>
                        {OUTCOME_LABEL[item.outcome]}
                      </span>
                    </span>
                    <span className="qmeta">
                      <span className="qm">
                        {item.marks > 0 ? `${item.marks} marks` : "marks n/a"}
                      </span>
                      <span className="mistakes-retry">Retry →</span>
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </>
      )}

      <ShareProgress
        chapters={chapters.map((chapter) => ({
          slug: chapter.slug,
          title: chapter.title,
          count: chapter.questions.length,
        }))}
      />
      <ResetProgress />
    </section>
  );
}
