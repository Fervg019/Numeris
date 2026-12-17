export const instant = false;

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { allChapters, getChapter } from "@/lib/bank";
import { Head, Foot } from "@/components/Chrome";
import { AnswersView } from "@/components/AnswersView";

export function generateStaticParams() {
  return allChapters().map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const chapter = getChapter(slug);
  return {
    title: chapter
      ? `Answer key · ${chapter.title} · axiom 4024`
      : "Answer key · axiom 4024",
  };
}

export default async function AnswersPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const chapter = getChapter(slug);
  if (!chapter) notFound();

  return (
    <>
      <Head />
      <main>
        <AnswersView
          chapter={{
            slug: chapter.slug,
            title: chapter.title,
            index: chapter.index,
            paper: chapter.paper,
            questions: chapter.questions.map((q) => ({
              n: q.n,
              marks: q.marks,
              answers: q.answers,
            })),
          }}
        />
      </main>
      <Foot />
    </>
  );
}

