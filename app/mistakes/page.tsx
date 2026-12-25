import type { Metadata } from "next";
import { allChapters } from "@/lib/bank";
import { Head, Foot } from "@/components/Chrome";
import { MistakesView } from "@/components/MistakesView";

export const metadata: Metadata = {
  title: "Mistakes · numeris 4024",
  description:
    "Retry the O Level Mathematics questions you marked Partly or Missed. Mark them Got it to clear them from the list.",
};

export default function MistakesPage() {
  const chapters = allChapters().map((c) => ({
    slug: c.slug,
    title: c.title,
    paper: c.paper,
    questions: c.questions.map((q) => ({ id: q.id, n: q.n, marks: q.marks })),
  }));

  return (
    <>
      <Head active="mistakes" />
      <main id="main" tabIndex={-1}>
        <section className="shell mistakes-head">
          <p className="eyebrow">Mistakes · Cambridge 4024</p>
          <h1 className="display small">
            Retry your <em>mistakes</em>.
          </h1>
          <p className="lede">
            Questions you marked Partly or Missed wait here. Retry one, then
            mark it again. When you mark it Got it, it leaves this list.
          </p>
        </section>
        <MistakesView chapters={chapters} />
      </main>
      <Foot />
    </>
  );
}
