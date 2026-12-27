import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { allChapters, getQuestionById } from "@/lib/bank";
import { Head, Foot } from "@/components/Chrome";
import { Practice } from "@/components/practice/Practice";
import { questionBodyHtml } from "@/lib/question";

export function generateStaticParams() {
  return allChapters().flatMap((c) => c.questions.map((q) => ({ id: q.id })));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const found = getQuestionById(id);
  if (!found) return { title: "Question · numeris 4024" };
  const clean = found.question.text.replace(/\s+/g, " ").trim();
  const excerpt = clean.length > 130 ? `${clean.slice(0, 127).trimEnd()}…` : clean;
  return {
    title: `${found.chapter.title} · Question ${found.question.n} · numeris 4024`,
    description: excerpt
      ? `Free O Level Mathematics (4024) practice, ${found.chapter.title}: ${excerpt}`
      : `Free O Level Mathematics (4024) practice: ${found.chapter.title}, question ${found.question.n}.`,
  };
}

export default async function QuestionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const found = getQuestionById(id);
  if (!found) notFound();
  const { chapter, question, index, prev, next } = found;

  const all = allChapters();
  const at = all.findIndex((c) => c.slug === chapter.slug);
  const following = at >= 0 ? all[at + 1] : undefined;
  const nextChapter = following
    ? { slug: following.slug, title: following.title }
    : null;

  return (
    <>
      <Head active="bank" context={chapter.title} hideTabs />
      <main id="main" tabIndex={-1}>
        <Practice
          chapter={{
            slug: chapter.slug,
            title: chapter.title,
            paper: chapter.paper,
            index: chapter.index,
          }}
          question={{
            id: question.id,
            n: question.n,
            marks: question.marks,
            svg: question.svg,
            bodyHtml: questionBodyHtml(question),
          }}
          questions={chapter.questions.map((q) => ({ id: q.id, n: q.n }))}
          index={index}
          prevId={prev?.id ?? null}
          nextId={next?.id ?? null}
          backHref={`/chapter/${chapter.slug}`}
          nextChapter={nextChapter}
        />
      </main>
      <Foot />
    </>
  );
}
