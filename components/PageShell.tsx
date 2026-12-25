import type { ReactNode } from "react";
import { Head, Foot } from "./Chrome";

/** Shared frame for the about, contact and legal pages. */
export function PageShell({
  eyebrow,
  title,
  em,
  lede,
  meta,
  children,
}: {
  eyebrow: string;
  title: string;
  em?: string;
  lede?: string;
  meta?: string;
  children: ReactNode;
}) {
  return (
    <>
      <Head />
      <main id="main" tabIndex={-1}>
        <article className="shell prose-page">
          <header className="prose-head">
            <p className="eyebrow">{eyebrow}</p>
            <h1 className="display small">
              {title}
              {em ? (
                <>
                  {" "}
                  <em>{em}</em>
                </>
              ) : null}
            </h1>
            {lede ? <p className="lede">{lede}</p> : null}
            {meta ? <p className="prose-meta">{meta}</p> : null}
          </header>
          <div className="prose">{children}</div>
        </article>
      </main>
      <Foot />
    </>
  );
}
