import {
  allChapters,
  bankTotals,
  chapterMarks,
  type Chapter,
} from "@/lib/bank";
import { BankView, type Book } from "@/components/BankView";
import { Head, Foot } from "@/components/Chrome";

function bookOf(chapters: Chapter[]): Book {
  return {
    rows: chapters.map((c) => ({
      index: c.index,
      slug: c.slug,
      title: c.title,
      blurb: c.blurb,
      questions: c.questions.length,
      marks: chapterMarks(c),
      schemes: c.questions.filter((q) => q.answers.length > 0).length,
    })),
    totals: bankTotals(chapters[0]?.paper ?? 1),
  };
}

export default function BankPage() {
  const chapters = allChapters();

  return (
    <>
      <Head active="bank" />
      <main>
        <BankView
          paper1={bookOf(chapters.filter((c) => c.paper === 1))}
          paper2={bookOf(chapters.filter((c) => c.paper === 2))}
        />
      </main>
      <Foot />
    </>
  );
}
