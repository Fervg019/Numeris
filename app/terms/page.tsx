import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/site";
import { PageShell } from "@/components/PageShell";

export const metadata: Metadata = {
  title: "Terms of use · numeris",
  description:
    "The terms for using numeris: free personal study, self-marking, copyright and acceptable use.",
};

export default function TermsPage() {
  return (
    <PageShell
      eyebrow="Legal"
      title="Terms of"
      em="use."
      meta={`Last updated: ${SITE.updated}`}
      lede="These terms explain how you may use numeris. The short version: use it for your own study, free of charge, and treat the content with care."
    >
      <h2>Using numeris</h2>
      <p>
        numeris is a free study site for Cambridge mathematics. It is run by
        Fasih Ajmal, based in Lahore, Pakistan. By using the site you agree to
        these terms. If you do not agree, please do not use the site.
      </p>
      <p>
        The site is free to use. There is no account, no subscription and no
        payment. We may change, pause or close parts of the site at any time,
        and we do not promise that it will always be available or free of
        errors.
      </p>

      <h2>Study aid, not an exam board</h2>
      <p>
        The questions, worked answers and mark notes are study aids. Some answers
        may contain mistakes. Marking is done by you,
        not by a teacher or exam board. Only the exam board can award a grade.
        Always compare with the official mark scheme and the guidance from your
        school.
      </p>
      <p>
        numeris is independent. It is not affiliated with or endorsed by
        Cambridge Assessment International Education.
      </p>

      <h2>Acceptable use</h2>
      <p>You may use numeris for your own personal study and revision. You agree that you will not:</p>
      <ul>
        <li>copy, scrape or bulk download the site, its code or its question bank to build or feed another site, app or dataset;</li>
        <li>sell, resell or redistribute the questions, mark schemes or access to them;</li>
        <li>upload or share the question sheets or mark scheme images elsewhere, including in groups or paid tutoring;</li>
        <li>try to break, overload or gain unauthorised access to the site;</li>
        <li>use the contact or waitlist form to send spam or false reports.</li>
      </ul>
      <p>
        Printing or saving a single question for your own revision is fine.
      </p>

      <h2>Copyright and licence</h2>
      <p>
        The site design, text and code are owned by numeris. The past paper
        questions and mark schemes are the copyright of Cambridge Assessment
        International Education and are included for personal study only. Full
        details are on the <Link href="/licence">copyright and licence</Link>{" "}
        page.
      </p>

      <h2>Your privacy</h2>
      <p>
        Your practice progress is stored in your browser, not on our server.
        Read the <Link href="/privacy">privacy policy</Link> to see what is
        saved and what happens when you email us.
      </p>

      <h2>Liability</h2>
      <p>
        The site is provided as it is. To the extent the law allows, we are not
        liable for any loss or damage that comes from using the site, from
        mistakes in the content, or from the site being unavailable.
      </p>
      <p>
        Nothing in these terms limits our liability for death or personal injury
        caused by our negligence, for fraud, or for anything else that cannot be
        limited by law. If you are a consumer, your legal rights are not
        affected by these terms.
      </p>

      <h2>Changes and governing law</h2>
      <p>
        We may update these terms as the site changes. The date at the top shows
        when they last changed. These terms are governed by the laws of
        Pakistan. If you have a question, please{" "}
        <Link href="/contact">contact us</Link>.
      </p>
    </PageShell>
  );
}
