"use client";

import { useState } from "react";
import { resetDaily } from "@/lib/daily";
import { resetProgress } from "@/lib/progress";
import { resetPracticeProgress } from "@/lib/practice-progress";
import { playSfx } from "@/lib/sound";

/** Clears marks, mistakes and saved places on this device, after a confirm step. */
export function ResetProgress() {
  const [step, setStep] = useState<"idle" | "confirm" | "done">("idle");

  const clear = () => {
    resetProgress();
    resetPracticeProgress();
    resetDaily();
    try {
      for (const key of Object.keys(window.sessionStorage)) {
        if (key.startsWith("numeris.visit.") || key.startsWith("numeris.count.")) {
          window.sessionStorage.removeItem(key);
        }
      }
    } catch {
      /* private mode: nothing else to clear */
    }
    playSfx("soft");
    setStep("done");
  };

  return (
    <section className="reset-box" aria-labelledby="reset-title">
      {step === "idle" && (
        <>
          <div>
            <h2 id="reset-title">Reset progress</h2>
            <p>
              Clear your marks, mistakes and saved place on this device. Your
              light or dark mode and sound setting stay as they are.
            </p>
          </div>
          <button
            type="button"
            className="btn ghost small"
            onClick={() => setStep("confirm")}
          >
            Reset progress…
          </button>
        </>
      )}
      {step === "confirm" && (
        <>
          <div>
            <h2 id="reset-title">Clear everything?</h2>
            <p>
              This cannot be undone. Marks, mistakes and saved places on this
              device will be deleted.
            </p>
          </div>
          <div className="reset-actions">
            <button type="button" className="btn small" onClick={clear}>
              Yes, clear my progress
            </button>
            <button
              type="button"
              className="btn ghost small"
              onClick={() => setStep("idle")}
            >
              Cancel
            </button>
          </div>
        </>
      )}
      {step === "done" && (
        <>
          <div>
            <h2 id="reset-title">Progress cleared.</h2>
            <p role="status">
              Your marks, mistakes and saved places on this device have been
              deleted.
            </p>
          </div>
          <button
            type="button"
            className="btn ghost small"
            onClick={() => setStep("idle")}
          >
            OK
          </button>
        </>
      )}
    </section>
  );
}
