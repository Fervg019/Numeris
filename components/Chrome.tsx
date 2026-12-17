"use client";

import Link from "next/link";
import { resetProgress } from "@/lib/progress";
import { LEVELS, useLevel } from "@/lib/theme";

export function Head({ active }: { active?: "bank" | "p2" }) {
  const { level, setLevel } = useLevel();

  return (
    <>
      <header className="head">
        <div className="shell head-in">
          <Link href="/" className="wordmark" aria-label="axiom home">
            <b>axiom</b>
            <i className="code code-o">4024</i>
            <i className="code code-add">4037</i>
            <i className="code code-a">9709</i>
            <i className="code code-f">9231</i>
          </Link>

          <nav className="nav" aria-label="Main">
            <Link href="/" className={active === "bank" ? "on" : ""}>
              Question bank
            </Link>
            <Link href="/?paper=2#papers" className={active === "p2" ? "on" : ""}>
              Paper 2
            </Link>
            <Link href="/#method">How it works</Link>
          </nav>

          <span className="spacer" />

          <div className="levels" role="group" aria-label="Level">
            {LEVELS.map((l) => (
              <button
                key={l.id}
                type="button"
                aria-pressed={level === l.id}
                title={l.full}
                onClick={() => setLevel(l.id)}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="level-banner">
        <div className="shell">
          <span data-for="add">
            <b>Theme preview</b> — the 4037 Additional Mathematics bank is not
            in this build. Cambridge O Level 4024 is live.
          </span>
          <span data-for="a">
            <b>Theme preview</b> — the 9709 A Level bank is not in this build.
            Cambridge O Level 4024 is live.
          </span>
          <span data-for="f">
            <b>Theme preview</b> — the 9231 Further Mathematics bank is not in
            this build. Cambridge O Level 4024 is live.
          </span>
        </div>
      </div>
    </>
  );
}

export function Foot() {
  return (
    <footer className="foot">
      <div className="shell foot-in">
        <span className="foot-mark">axiom</span>
        <span className="fine">
          Cambridge O Level Mathematics 4024 · topical question bank
        </span>
        <span className="fine">
          Question sheets set from the 2026 worksheet archive · mark schemes ©
          Cambridge
        </span>
        <span className="fine">
          Progress stays in this browser ·{" "}
          <button
            type="button"
            className="reset"
            onClick={() => {
              if (
                window.confirm(
                  "Clear every marked-done question and revealed answer on this device?"
                )
              ) {
                resetProgress();
              }
            }}
          >
            Reset
          </button>
        </span>
      </div>
    </footer>
  );
}
