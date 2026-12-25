import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/site";
import { PageShell } from "@/components/PageShell";

export const metadata: Metadata = {
  title: "Copyright and licence · numeris",
  description:
    "Copyright and licence for numeris: personal study use, Cambridge past paper copyright, and how to ask for permission.",
};

export default function LicencePage() {
  return (
    <PageShell
      eyebrow="Legal"
      title="Copyright and"
      em="licence."
      meta={`Last updated: ${SITE.updated}`}
      lede="Who owns what on numeris, and what you may do with it."
    >
      <div className="prose-note">
        <p>
          <b>In short.</b> Use numeris for your own revision. You may share a
          link. Do not copy the site or the question bank into another product
          or share the papers elsewhere. The past papers and mark schemes belong
          to Cambridge Assessment International Education.
        </p>
      </div>

      <h2>1. The numeris site</h2>
      <p>
        The numeris name, design, layout, written text, code and the way the
        question bank and answers are organised are © numeris 2026.
      </p>
      <p>You may:</p>
      <ul>
        <li>use the site for your own personal, non-commercial study;</li>
        <li>share a link to the site or to a single question page;</li>
        <li>print a question sheet for your own revision.</li>
      </ul>
      <p>You may not, without our written permission:</p>
      <ul>
        <li>copy, adapt or reuse the site design, code or layout in another site or app;</li>
        <li>copy or scrape the question bank, worked answers or mark notes in bulk;</li>
        <li>use the site or its content for commercial teaching, tutoring, publishing or advertising.</li>
      </ul>

      <h2>2. Cambridge past papers and mark schemes</h2>
      <p>
        The exam questions and mark schemes on numeris come from Cambridge past
        papers. They are the copyright of Cambridge Assessment International
        Education. All rights in that material remain with Cambridge.
      </p>
      <p>
        They are included on numeris for personal study and revision only. They
        are not licensed for resale, redistribution or commercial use. That
        means you should not upload question sheets or mark scheme images to
        other sites, share them in groups, or include them in paid tutoring
        materials.
      </p>
      <p>
        numeris is an independent study project. It is not affiliated with or
        endorsed by Cambridge Assessment International Education.
      </p>

      <h2>3. If you own the rights</h2>
      <p>
        If you believe something on this site belongs to you, or you want a
        question or answer removed, please{" "}
        <Link href="/contact">contact us</Link> with the question ID or a link.
        We will look at it and act promptly.
      </p>

      <h2>4. Copyright notice</h2>
      <p>
        © 2026 numeris. Past paper questions and mark schemes © Cambridge
        Assessment International Education. Included for personal study only.
        Not affiliated with or endorsed by Cambridge.
      </p>

      <h2>5. Questions</h2>
      <p>
        If you are unsure whether a use is allowed, please ask us first. Email{" "}
        <a href={`mailto:${SITE.email}`}>{SITE.email}</a> or use the{" "}
        <Link href="/contact">contact page</Link>. This page explains our rules
        in plain words; it is not legal advice.
      </p>
    </PageShell>
  );
}
