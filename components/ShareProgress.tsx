"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { progressFor, useProgress } from "@/lib/progress";
import { isMistake, usePracticeProgress } from "@/lib/practice-progress";
import { playSfx } from "@/lib/sound";

type Status = "idle" | "copied" | "shared" | "fail";

function subscribeNothing() {
  return () => {};
}

/**
 * A short progress summary the reader can share or copy.
 * Uses the device share sheet when there is one, then the clipboard.
 */
export function ShareProgress({
  chapters,
}: {
  chapters: { slug: string; title: string; count: number }[];
}) {
  const store = useProgress();
  const practice = usePracticeProgress();
  const hydrated = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false
  );
  const [status, setStatus] = useState<Status>("idle");
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    []
  );

  const total = chapters.reduce((sum, chapter) => sum + chapter.count, 0);
  const done = chapters.reduce(
    (sum, chapter) => sum + progressFor(store, chapter.slug).done.length,
    0
  );
  const mistakes = Object.values(practice.results).filter((result) =>
    isMistake(result.outcome)
  ).length;

  if (!hydrated || (done === 0 && mistakes === 0)) return null;

  const summary = `My numeris progress: ${done.toLocaleString("en-GB")} of ${total.toLocaleString(
    "en-GB"
  )} O Level Maths questions marked Got it${
    mistakes > 0 ? ` · ${mistakes} to retry` : ""
  }.`;

  const mark = (next: Status) => {
    setStatus(next);
    if (timer.current) window.clearTimeout(timer.current);
    if (next === "copied" || next === "shared") {
      timer.current = window.setTimeout(() => setStatus("idle"), 2600);
    }
  };

  const share = async () => {
    const shareText = `${summary} Practise free at ${window.location.origin}`;
    playSfx("paper");
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "My numeris progress", text: shareText });
        mark("shared");
        return;
      } catch (error) {
        if ((error as DOMException)?.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(shareText);
      mark("copied");
    } catch {
      mark("fail");
    }
  };

  return (
    <section className="share-box" aria-labelledby="share-title">
      <div>
        <h2 id="share-title">Share your progress</h2>
        <p>
          Send a short summary to a friend, a parent or your teacher. It only
          includes your totals, not your answers.
        </p>
      </div>
      <p className="share-summary">{summary}</p>
      <div className="share-actions">
        <button type="button" className="btn ghost small" onClick={share}>
          {status === "copied"
            ? "Copied"
            : status === "shared"
              ? "Shared"
              : status === "fail"
                ? "Try share again"
                : "Share my progress"}
        </button>
        <span className="form-status" role="status" aria-live="polite">
          {status === "copied"
            ? "Copied. Paste it in a message."
            : status === "shared"
              ? "Shared."
              : status === "fail"
                ? "Could not copy. Select the summary above and copy it."
                : ""}
        </span>
      </div>
    </section>
  );
}
