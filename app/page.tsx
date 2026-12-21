import { bankTotals } from "@/lib/bank";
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

  return (
    <>
      <Head active="home" />
      <main>
        <HomeIntro papers={papers} />
      </main>
      <Foot />
    </>
  );
}
