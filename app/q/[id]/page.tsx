import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { allChapters, getQuestionById } from "@/lib/bank";
import { Head, Foot } from "@/components/Chrome";
import { Practice } from "@/components/practice/Practice";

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
  return {
    title: found
      ? `${found.chapter.title} · Question ${found.question.n} · numeris 4024`
      : "Question · numeris 4024",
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

  return (
    <>
      <Head active="bank" />
      <main>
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
          }}
          questions={chapter.questions.map((q) => ({ id: q.id, n: q.n }))}
          index={index}
          prevId={prev?.id ?? null}
          nextId={next?.id ?? null}
          backHref={`/chapter/${chapter.slug}`}
        />
      </main>
      <Foot />
    </>
  );
}
