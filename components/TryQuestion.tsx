"use client";

import Link from "next/link";
import { useState } from "react";
import { renderMathHtml } from "@/lib/math";

/* One original question from Coordinate geometry, for the home page demo. */
const STEM = "The points $A(-2, 1)$ and $B(4, 7)$ are joined by a line segment.";
const PARTS = [
  { label: "(a)", marks: 2, prompt: "Find the coordinates of the midpoint of $AB$." },
  { label: "(b)", marks: 2, prompt: "Find the gradient of $AB$." },
];
const STEPS = [
  "(a) Add the $x$-coordinates and halve: $\\frac{-2 + 4}{2} = 1$. Add the $y$-coordinates and halve: $\\frac{1 + 7}{2} = 4$. The midpoint is $(1, 4)$.",
  "(b) Change in $y$ is $7 - 1 = 6$. Change in $x$ is $4 - (-2) = 6$. Gradient $= \\frac{6}{6} = 1$.",
];

export function TryQuestion() {
  const [shown, setShown] = useState(0);
  const [marked, setMarked] = useState(false);

  const next = () => {
    if (shown < STEPS.length) setShown(shown + 1);
    else setMarked(true);
  };

  const label = marked
    ? ""
    : shown === 0
      ? "Show first step"
      : shown < STEPS.length
        ? "Next step"
        : "Mark it: Got it";
  const sfx = shown === 0 ? "paper" : shown < STEPS.length ? "step" : "tick";

  return (
    <section className="shell try-section" id="try" aria-label="Try a question">
      <div className="try-head">
        <h2 className="home-h2">Try one now</h2>
        <p className="try-daily">
          Today:{" "}
          <b aria-live="polite">
            <span key={marked ? "one" : "zero"} className="try-tally">
              {marked ? "1" : "0"}
            </span>{" "}
            / 3
          </b>
        </p>
      </div>

      <div className="try-card">
        <div className="q-sheet-body try-body">
          <p className="q-stem" dangerouslySetInnerHTML={{ __html: renderMathHtml(STEM) }} />
          <ol className="q-parts">
            {PARTS.map((part) => (
              <li className="q-part" key={part.label}>
                <span className="q-part-label">{part.label}</span>
                <span
                  className="q-part-prompt"
                  dangerouslySetInnerHTML={{ __html: renderMathHtml(part.prompt) }}
                />
                <span className="q-part-marks">[{part.marks}]</span>
              </li>
            ))}
          </ol>

          {shown > 0 && (
            <ol className="try-steps">
              {STEPS.slice(0, shown).map((step, i) => (
                <li className="try-step" key={i}>
                  <span className="try-step-label">Step {i + 1}</span>
                  <p dangerouslySetInnerHTML={{ __html: renderMathHtml(step) }} />
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="try-foot">
          {marked ? (
            <p className="try-marked" role="status">
              <span className="try-tick" aria-hidden="true">
                <svg viewBox="0 0 56 44" width="40" height="32">
                  <path d="M5 24 L21 39 L51 6" />
                </svg>
              </span>
              <span>
                <b>Marked.</b> One question today. Three a day keeps the habit.
              </span>
            </p>
          ) : (
            <button type="button" className="btn" onClick={next} data-sfx={sfx}>
              {label}
            </button>
          )}
          {marked ? (
            <Link className="try-link" href="/q/cg-0019">
              Open this question in Coordinate geometry →
            </Link>
          ) : (
            <p className="try-note">No account. Nothing is saved in this demo.</p>
          )}
        </div>
      </div>
    </section>
  );
}
