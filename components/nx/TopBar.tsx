import Link from "next/link";

export type NxSection = "practise" | "mistakes" | "mocks";

export function TopBar({ active }: { active?: NxSection }) {
  return (
    <header className="nx-topbar">
      <div className="nx-topbar-in">
        <Link href="/" className="nx-brand" aria-label="Numeris home">
          <span className="nx-brand-name">Numeris</span>
          <span className="nx-brand-code">4024</span>
        </Link>
        <nav className="nx-nav" aria-label="Main">
          <Link
            href="/bank"
            className={active === "practise" ? "is-active" : undefined}
            aria-current={active === "practise" ? "page" : undefined}
          >
            Practise
          </Link>
          <Link
            href="/mistakes"
            className={active === "mistakes" ? "is-active" : undefined}
            aria-current={active === "mistakes" ? "page" : undefined}
          >
            Mistakes
          </Link>
          <Link
            href="/mocks"
            className={active === "mocks" ? "is-active" : undefined}
            aria-current={active === "mocks" ? "page" : undefined}
          >
            Mock exams
          </Link>
        </nav>
        <form className="nx-search" action="/search" method="get" role="search">
          <label className="nx-sr-only" htmlFor="nx-search-input">
            Search questions
          </label>
          <input
            id="nx-search-input"
            name="q"
            type="search"
            placeholder="Search questions"
            autoComplete="off"
          />
        </form>
      </div>
    </header>
  );
}
