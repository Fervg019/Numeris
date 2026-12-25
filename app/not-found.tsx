import Link from "next/link";
import { Head, Foot } from "@/components/Chrome";

export default function NotFound() {
  return (
    <>
      <Head />
      <main id="main" tabIndex={-1}>
        <section className="shell lockpage">
          <p className="eyebrow">404 · Not found</p>
          <h1 className="display small">
            This page is <em>missing</em>.
          </h1>
          <p className="lede">
            The chapter or question you asked for is not in the question bank.
            Check the address, or start again from the home page.
          </p>
          <div className="hero-actions">
            <Link className="btn" href="/">
              Back to home
            </Link>
            <Link className="btn ghost" href="/bank">
              Question bank
            </Link>
          </div>
        </section>
      </main>
      <Foot />
    </>
  );
}
