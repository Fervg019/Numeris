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
  if (!chapter) return { title: "Chapter not found · numeris 4024" };
  return {
    title: `${chapter.title} · Paper ${chapter.paper} · numeris 4024`,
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

  const all = allChapters();
  const at = all.findIndex((c) => c.slug === chapter.slug);
  const following = at >= 0 ? all[at + 1] : undefined;
  const nextChapter = following
    ? { slug: following.slug, title: following.title }
    : null;

  return (
    <>
      <Head active="bank" context={chapter.title} />
      <main id="main" tabIndex={-1}>
        <ChapterView
          nextChapter={nextChapter}
          chapter={{
            slug: chapter.slug,
            title: chapter.title,
            index: chapter.index,
            paper: chapter.paper,
            blurb: chapter.blurb,
            marks: chapterMarks(chapter),
            questions: chapter.questions.map((q) => ({
              id: q.id,
              n: q.n,
              marks: q.marks,
            })),
          }}
        />
      </main>
      <Foot />
    </>
  );
}
