"use client";

import Link from "next/link";
import { resetProgress } from "@/lib/progress";
import { resetPracticeProgress } from "@/lib/practice-progress";

export function Head({ active }: { active?: "home" | "bank" | "search" }) {
  return (
    <header className="head">
      <div className="shell head-in">
        <Link href="/" className="wordmark" aria-label="numeris home">
          <b>numeris</b>
          <i className="code">4024</i>
        </Link>

        <nav className="nav" aria-label="Main">
          <Link href="/" className={active === "home" ? "on" : ""}>
            Home
          </Link>
          <Link href="/bank" className={active === "bank" ? "on" : ""}>
            Question bank
          </Link>
          <Link href="/search" className={active === "search" ? "on" : ""}>
            Search
          </Link>
          <Link href="/#how-it-works">How it works</Link>
        </nav>

        <span className="spacer" />
        {active !== "bank" && (
          <Link className="head-cta" href="/bank">
            Start practice →
          </Link>
        )}
      </div>
    </header>
  );
}

export function Foot() {
  return (
    <footer className="foot">
      <div className="shell foot-in">
        <div className="foot-top">
          <div className="foot-brand">
            <span className="foot-mark">numeris</span>
            <span className="fine">
              Cambridge O Level Mathematics 4024 · topical question bank
            </span>
          </div>
          <nav className="foot-links" aria-label="Footer">
            <Link href="/">Home</Link>
            <Link href="/bank">Question bank</Link>
            <Link href="/search">Search</Link>
            <Link href="/#how-it-works">How it works</Link>
            <button
              type="button"
              className="reset"
              onClick={() => {
                if (
                  window.confirm(
                    "Clear all progress, saved marks and revealed answers on this device?"
                  )
                ) {
                  resetProgress();
                  resetPracticeProgress();
                }
              }}
            >
              Reset progress
            </button>
          </nav>
        </div>
        <p className="foot-fine">
          Question sheets from the 2026 worksheet archive · mark schemes ©
          Cambridge · For personal study only. Progress stays in this browser.
        </p>
      </div>
    </footer>
  );
}
