import Link from "next/link";
import { Head, Foot } from "@/components/Chrome";

export default function NotFound() {
  return (
    <>
      <Head />
      <main>
        <section className="shell lockpage">
          <p className="eyebrow">404 · Not in the bank</p>
          <h1 className="display small">
            This sheet is <em>missing</em>.
          </h1>
          <p className="lede">
            The chapter or question you asked for is not in the 4024 archive.
            Check the address, or start again from the ledger.
          </p>
          <div className="hero-actions">
            <Link className="btn" href="/">
              Back to the question bank
            </Link>
            <Link className="btn ghost" href="/?paper=2">
              Paper 2
            </Link>
          </div>
        </section>
      </main>
      <Foot />
    </>
  );
}
