import {
  allChapters,
  bankTotals,
  chapterMarks,
  type Chapter,
} from "@/lib/bank";
import { HomeView, type Book } from "@/components/HomeView";
import { Head, Foot } from "@/components/Chrome";

export const instant = false;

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

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ paper?: string }>;
}) {
  const chapters = allChapters();
  const { paper } = await searchParams;
  const initialPaper = paper === "2" ? 2 : 1;

  return (
    <>
      <Head active={initialPaper === 2 ? "p2" : "bank"} />
      <main>
        <HomeView
          paper1={bookOf(chapters.filter((c) => c.paper === 1))}
          paper2={bookOf(chapters.filter((c) => c.paper === 2))}
          initialPaper={initialPaper}
        />
      </main>
      <Foot />
    </>
  );
}
