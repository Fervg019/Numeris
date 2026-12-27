import { allChapters, bankTotals } from "@/lib/bank";
import { HomeIntro } from "@/components/HomeIntro";
import { Head, Foot } from "@/components/Chrome";

export default function Home() {
  const totalChapters = allChapters().length;
  const totalQuestions = bankTotals(1).questions + bankTotals(2).questions;

  return (
    <>
      <Head active="home" />
      <main id="main" tabIndex={-1}>
        <HomeIntro
          totalQuestions={totalQuestions}
          totalChapters={totalChapters}
        />
      </main>
      <Foot />
    </>
  );
}
