import type { Metadata } from "next";
import Link from "next/link";
import { bankTotals } from "@/lib/bank";
import { PageShell } from "@/components/PageShell";

export const metadata: Metadata = {
  title: "About · numeris",
  description:
    "numeris is a free place to practise Cambridge O Level Mathematics 4024, with Add Maths, A Level Mathematics and Further Maths on the way.",
};

export default function AboutPage() {
  const totalQuestions =
    bankTotals(1).questions + bankTotals(2).questions;
  const totalChapters = bankTotals(1).chapters + bankTotals(2).chapters;

  return (
    <PageShell
      eyebrow="About · numeris"
      title="About"
      em="numeris."
      lede="numeris is a free place to practise exam mathematics, one calm sheet at a time."
    >
      <h2>What it is</h2>
      <p>
        numeris is a study site for Cambridge mathematics. Cambridge O Level
        Mathematics (4024) is live now, with{" "}
        {totalQuestions.toLocaleString("en-GB")} questions across{" "}
        {totalChapters} topics. Every question is a clean exam sheet. You can
        take a hint, reveal the worked answer one marking step at a time, and
        mark your own attempt as Got it, Partly or Missed.
      </p>
      <p>
        Questions you mark Partly or Missed wait in{" "}
        <Link href="/mistakes">Mistakes</Link> so you can retry them. Your
        progress is saved in this browser only. There is no account to make.
      </p>
      <p>
        It is free to use. There are no adverts, no paid plans and no tracking
        scripts.
      </p>

      <h2>Who it is for</h2>
      <p>
        It is made for students who are studying O Level Mathematics on their
        own or alongside school. Parents and tutors can use it to find extra
        practice for a topic. Pick a chapter, work with paper and pen, then
        check your steps here.
      </p>

      <h2>What is coming next</h2>
      <p>
        The aim is one path from O Level to Further Maths. Three more levels
        are on the way:
      </p>
      <ul>
        <li>Add Maths (4037) is in progress.</li>
        <li>A Level Mathematics (9709) is in progress.</li>
        <li>A Level Further Maths (9231) is planned.</li>
      </ul>
      <p>
        Only O Level is open today. You can{" "}
        <Link href="/#waitlist">ask us to tell you when a level opens</Link>.
      </p>

      <h2>Where the questions come from</h2>
      <p>
        The questions and mark schemes are from Cambridge past papers. They are
        the copyright of Cambridge Assessment International Education and are
        used here for personal study only. numeris is independent. It is not
        affiliated with or endorsed by Cambridge. Read more on the{" "}
        <Link href="/licence">copyright and licence</Link> page.
      </p>

      <h2>Get in touch</h2>
      <p>
        Corrections and ideas are welcome. Use the{" "}
        <Link href="/contact">contact page</Link> or email us.
      </p>
    </PageShell>
  );
}
