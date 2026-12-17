export const instant = false;

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { allChapters, chapterMarks, getChapter } from "@/lib/bank";
import { Head, Foot } from "@/components/Chrome";
import { ChapterView } from "@/components/ChapterView";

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
  if (!chapter) return { title: "Chapter not found · axiom 4024" };
  return {
    title: `${chapter.title} · Paper ${chapter.paper} · axiom 4024`,
    description: chapter.blurb || undefined,
  };
}

export default async function ChapterPage({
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
        <ChapterView
          chapter={{
            slug: chapter.slug,
            title: chapter.title,
            folder: chapter.folder,
            index: chapter.index,
            paper: chapter.paper,
            blurb: chapter.blurb,
            marks: chapterMarks(chapter),
            questions: chapter.questions.map((q) => ({
              n: q.n,
              marks: q.marks,
              text: q.text,
              scheme: q.answers.length > 0,
            })),
          }}
        />
      </main>
      <Foot />
    </>
  );
}

