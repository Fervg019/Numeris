import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { allChapters, getQuestion } from "@/lib/bank";

const staticExport = process.env.NUMERIS_STATIC_EXPORT === "1";

export function generateStaticParams() {
  return allChapters().flatMap((c) =>
    c.questions.map((q) => ({ slug: c.slug, n: q.n }))
  );
}

/**
 * Old question URL: send the reader to the stable id.
 * Server builds redirect with a 307. Static export writes a page with an
 * instant meta refresh and a link, because redirects do not exist there.
 */
export default async function LegacyPracticePage({
  params,
}: {
  params: Promise<{ slug: string; n: string }>;
}) {
  const { slug, n } = await params;
  const found = getQuestion(slug, n);
  if (!found) notFound();
  const to = `/q/${found.question.id}`;
  if (!staticExport) redirect(to);

  return (
    <main id="main" tabIndex={-1} className="shell lockpage">
      <meta httpEquiv="refresh" content={`0; url=${to}`} />
      <p className="eyebrow">Old link</p>
      <h1 className="display small">
        This question <em>moved</em>.
      </h1>
      <p className="lede">
        Question {found.question.n} of {found.chapter.title} now has its own page.
      </p>
      <div className="hero-actions">
        <Link className="btn" href={to} prefetch={false}>
          Open question {found.question.n}
        </Link>
      </div>
    </main>
  );
}
