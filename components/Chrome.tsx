import Link from "next/link";
import { SoundToggle } from "./SoundToggle";

export function Head({
  active,
}: {
  active?: "home" | "bank" | "search" | "mistakes";
}) {
  return (
    <header className="head">
      <div className="shell head-in">
        <Link href="/" className="wordmark" aria-label="numeris home">
          <b>numeris</b>
          <i className="code">mathematics</i>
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
          <Link href="/mistakes" className={active === "mistakes" ? "on" : ""}>
            Mistakes
          </Link>
        </nav>

        <span className="spacer" />
        <SoundToggle />
        {active !== "bank" && active !== "home" && (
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
            <span className="fine">Mathematics · O Level to Further Maths</span>
          </div>
          <nav className="foot-links" aria-label="Footer">
            <Link href="/">Home</Link>
            <Link href="/bank">Question bank</Link>
            <Link href="/search">Search</Link>
            <Link href="/mistakes">Mistakes</Link>
          </nav>
        </div>
        <p className="foot-status">
          O Level is live · Add Maths, A Level Maths and Further Maths are in progress
        </p>
        <p className="foot-fine">
          Question sheets from the 2026 worksheet archive · mark schemes ©
          Cambridge · For personal study only. Progress stays in this browser.
        </p>
      </div>
    </footer>
  );
}
