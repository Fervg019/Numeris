import { allChapters, bankTotals } from "@/lib/bank";
import { HomeIntro, type PaperSummary } from "@/components/HomeIntro";
import { Head, Foot } from "@/components/Chrome";

export default function Home() {
  const papers = ([1, 2] as const).map((paper) => {
    const totals = bankTotals(paper);
    return {
      paper,
      chapters: totals.chapters,
      questions: totals.questions,
      marks: totals.marks,
    } satisfies PaperSummary;
  });
  const chapters = allChapters().map((chapter) => ({
    slug: chapter.slug,
    title: chapter.title,
  }));

  return (
    <>
      <Head active="home" />
      <main id="main" tabIndex={-1}>
        <HomeIntro papers={papers} chapters={chapters} />
      </main>
      <Foot />
    </>
  );
}
