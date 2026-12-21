import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { allChapters, getQuestion } from "@/lib/bank";
import { Head, Foot } from "@/components/Chrome";
import { Practice } from "@/components/Practice";

export function generateStaticParams() {
  return allChapters().flatMap((c) =>
    c.questions.map((q) => ({ slug: c.slug, n: q.n }))
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; n: string }>;
}): Promise<Metadata> {
  const { slug, n } = await params;
  const found = getQuestion(slug, n);
  return {
    title: found
      ? `${found.chapter.title} · Question ${found.question.n} · numeris 4024`
      : "Question · numeris 4024",
  };
}

export default async function PracticePage({
  params,
}: {
  params: Promise<{ slug: string; n: string }>;
}) {
  const { slug, n } = await params;
  const found = getQuestion(slug, n);
  if (!found) notFound();

  return (
    <>
      <Head active="bank" />
      <main>
        <Practice
          chapter={{
            slug: found.chapter.slug,
            title: found.chapter.title,
            index: found.chapter.index,
            paper: found.chapter.paper,
          }}
          question={{
            n: found.question.n,
            marks: found.question.marks,
            svg: found.question.svg,
          }}
          index={found.index}
          total={found.chapter.questions.length}
          prev={found.prev?.n ?? null}
          next={found.next?.n ?? null}
        />
      </main>
      <Foot />
    </>
  );
}
