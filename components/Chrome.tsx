import Link from "next/link";
import { ModeToggle } from "./ModeToggle";
import { SoundToggle } from "./SoundToggle";

export function Head({
  active,
  context,
}: {
  active?: "home" | "bank" | "search" | "mistakes";
  /** Short page name, such as the chapter title, kept in the sticky header. */
  context?: string;
}) {
  const current = (key: NonNullable<typeof active>) =>
    active === key ? ("page" as const) : undefined;

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className={`head${context ? " has-context" : ""}`}>
        <div className="shell head-in">
          <Link href="/" className="wordmark" aria-label="numeris home">
            <b>numeris</b>
            <i className="code">mathematics</i>
          </Link>
          {context ? (
            <span className="head-context" title={context}>
              {context}
            </span>
          ) : null}

          <nav className="nav" aria-label="Main">
            <Link
              href="/"
              className={active === "home" ? "on" : ""}
              aria-current={current("home")}
            >
              Home
            </Link>
            <Link
              href="/bank"
              className={active === "bank" ? "on" : ""}
              aria-current={current("bank")}
            >
              Question bank
            </Link>
            <Link
              href="/search"
              className={active === "search" ? "on" : ""}
              aria-current={current("search")}
            >
              Search
            </Link>
            <Link
              href="/mistakes"
              className={active === "mistakes" ? "on" : ""}
              aria-current={current("mistakes")}
            >
              Mistakes
            </Link>
          </nav>

          <span className="spacer" />
          <ModeToggle />
          <SoundToggle />
          {active !== "bank" && active !== "home" && (
            <Link className="head-cta" href="/bank">
              Start practice →
            </Link>
          )}
        </div>
      </header>
    </>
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
          <nav className="foot-links" aria-label="About, contact and legal">
            <Link href="/about">About</Link>
            <Link href="/contact">Contact</Link>
            <Link href="/accessibility">Accessibility</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/licence">Licence</Link>
          </nav>
        </div>
        <p className="foot-status">
          Free to use · O Level is live · Add Maths, A Level Maths and Further
          Maths are in progress
        </p>
        <p className="foot-fine">
          © 2026 numeris. Past paper questions and mark schemes are © Cambridge
          Assessment International Education and are included for personal study
          only. numeris is not affiliated with or endorsed by Cambridge.
        </p>
      </div>
    </footer>
  );
}
