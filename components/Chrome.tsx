import Link from "next/link";
import { LogoMark, TAGLINE } from "./Logo";
import { ModeToggle } from "./ModeToggle";
import { SoundToggle } from "./SoundToggle";

type Tab = "home" | "bank" | "search" | "mistakes";

const TABS: { key: Tab; href: string; label: string }[] = [
  { key: "home", href: "/", label: "Home" },
  { key: "bank", href: "/bank", label: "Bank" },
  { key: "search", href: "/search", label: "Search" },
  { key: "mistakes", href: "/mistakes", label: "Retry" },
];

function TabIcon({ tab }: { tab: Tab }) {
  const common = {
    width: 20,
    height: 20,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  if (tab === "home") {
    return (
      <svg {...common}>
        <path d="M4 11.2 12 4l8 7.2" />
        <path d="M6.2 9.8V20h11.6V9.8" />
      </svg>
    );
  }
  if (tab === "bank") {
    return (
      <svg {...common}>
        <path d="M5 5.5h14v13H5z" />
        <path d="M9 5.5v13M5 10.5h14" />
      </svg>
    );
  }
  if (tab === "search") {
    return (
      <svg {...common}>
        <circle cx="11" cy="11" r="5.6" />
        <path d="m15.4 15.4 4.1 4.1" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M5 12a7 7 0 1 0 2.2-5.1" />
      <path d="M5 5v4h4" />
    </svg>
  );
}

export function Head({
  active,
  context,
  hideTabs = false,
}: {
  active?: Tab;
  /** Short page name, such as the chapter title, kept in the sticky header. */
  context?: string;
  /** Hide the phone bottom bar while practising a question. */
  hideTabs?: boolean;
}) {
  const current = (key: Tab) =>
    active === key ? ("page" as const) : undefined;

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className={`head${context ? " has-context" : ""}`}>
        <div className="shell head-in">
          <Link href="/" className="wordmark" aria-label={`numeris, ${TAGLINE} — home`}>
            <LogoMark />
            <span className="wordmark-text">
              <b>numeris</b>
              <span className="logo-tag">{TAGLINE}</span>
            </span>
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
              Bank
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
              Retry
            </Link>
          </nav>

          <span className="spacer" />
          <ModeToggle />
          <SoundToggle />
          {active !== "bank" && active !== "home" && (
            <Link className="head-cta" href="/bank">
              Start practising
            </Link>
          )}
        </div>
      </header>

      {hideTabs ? null : (
        <nav className="tabbar" aria-label="Quick links">
          {TABS.map((tab) => (
            <Link
              key={tab.key}
              href={tab.href}
              className={active === tab.key ? "on" : ""}
              aria-current={current(tab.key)}
            >
              <TabIcon tab={tab.key} />
              {tab.label}
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}

export function Foot() {
  return (
    <footer className="foot">
      <div className="shell foot-in">
        <div className="foot-top">
          <div className="foot-brand">
            <span className="foot-mark">
              <LogoMark />
              <span>numeris</span>
              <span className="logo-tag">{TAGLINE}</span>
            </span>
            <span className="fine">Free O Level Mathematics (4024) practice</span>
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
        <p className="foot-fine">
          © 2026 numeris. Past paper questions and mark schemes are © Cambridge
          Assessment International Education and are included for personal study
          only. numeris is not affiliated with or endorsed by Cambridge.
        </p>
      </div>
    </footer>
  );
}
