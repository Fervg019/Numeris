"use client";

import Link from "next/link";
import { progressFor, useProgress } from "@/lib/progress";
import { isMistake, usePracticeProgress } from "@/lib/practice-progress";
import { useDaily } from "@/lib/daily";

/**
 * A short welcome-back card for readers with saved progress.
 * It shows the last question, total marks and today's small goal.
 * Hidden until the browser stores are read, and hidden for new readers.
 */
export function ContinueCard({
  chapters,
  totalQuestions,
}: {
  chapters: { slug: string; title: string }[];
  totalQuestions: number;
}) {
  const store = useProgress();
  const practice = usePracticeProgress();
  const daily = useDaily();

  const done = chapters.reduce(
    (sum, chapter) => sum + progressFor(store, chapter.slug).done.length,
    0
  );
  const results = Object.values(practice.results);
  const mistakes = results.filter((result) => isMistake(result.outcome)).length;
  const last = practice.last;
  const lastChapter = last
    ? chapters.find((chapter) => chapter.slug === last.chapter)
    : null;

  /* A reader who only opened a question has nothing to welcome back yet. */
  if (done === 0 && results.length === 0 && daily.count === 0) return null;

  const shown = Math.min(daily.count, daily.goal);
  const pct = Math.min(100, (daily.count / daily.goal) * 100);

  return (
    <section className="shell continue-wrap" aria-label="Your progress">
      <div className="continue-card">
        <div className="continue-copy">
          <p className="eyebrow">Welcome back</p>
          <h2>
            Pick up where you <em>left off</em>.
          </h2>
          <p className="continue-stats">
            <b>{done.toLocaleString("en-GB")}</b> of{" "}
            {totalQuestions.toLocaleString("en-GB")} marked Got it
            {mistakes > 0 ? (
              <>
                {" "}
                · <b>{mistakes}</b> to retry
              </>
            ) : null}
          </p>
        </div>

        <div className="continue-side">
          <div className="daily">
            <div className="daily-head">
              <span className="k">Today’s goal</span>
              <span className="daily-count">
                {shown} / {daily.goal}
              </span>
            </div>
            <div
              className="daily-bar"
              role="progressbar"
              aria-label="Questions marked today"
              aria-valuemin={0}
              aria-valuemax={daily.goal}
              aria-valuenow={shown}
              aria-valuetext={`${shown} of ${daily.goal} questions marked today`}
            >
              <i style={{ width: `${pct}%` }} />
            </div>
            <p className="daily-note">
              {daily.met
                ? "Goal met. Come back tomorrow and mark 3 more."
                : `Mark ${daily.goal} questions today. Come back tomorrow for 3 more.`}
            </p>
          </div>

          <div className="continue-actions">
            {last ? (
              <Link className="btn" href={`/q/${last.id}`} prefetch={false}>
                {lastChapter ? `Continue: ${lastChapter.title}` : "Continue"} →
              </Link>
            ) : (
              <Link className="btn" href="/bank">
                Open the question bank
              </Link>
            )}
            {mistakes > 0 ? (
              <Link className="btn ghost" href="/mistakes">
                Retry mistakes
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
