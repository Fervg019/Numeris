import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/site";
import { PageShell } from "@/components/PageShell";

export const metadata: Metadata = {
  title: "Accessibility · numeris",
  description:
    "How numeris works with keyboards, screen readers and reduced motion, and what we are still improving.",
};

export default function AccessibilityPage() {
  return (
    <PageShell
      eyebrow="Accessibility"
      title="Using numeris"
      em="your way."
      meta={`Last updated: ${SITE.updated}`}
      lede="numeris should be usable with a keyboard, a screen reader, a touchscreen or your own display settings. This page says what works and what does not yet."
    >
      <h2>What we aim for</h2>
      <p>
        We aim to meet the Web Content Accessibility Guidelines (WCAG) 2.2
        level AA. We check the site with keyboard use, zoom, contrast checks and
        automated audits. We do not claim full conformance yet.
      </p>

      <h2>What is in place</h2>
      <ul>
        <li>A skip link lets you jump straight to the page content.</li>
        <li>Every page has one main heading and one main landmark.</li>
        <li>Links and buttons show a clear focus outline and work with the keyboard.</li>
        <li>In practice, arrow keys move between questions, H opens the hint and A shows the answer.</li>
        <li>Colour contrast is at least 4.8:1 for body text in both light and dark mode.</li>
        <li>Buttons and links are at least 44 pixels tall on phones.</li>
        <li>Light and dark mode both work, and the question sheet always stays on light paper.</li>
        <li>Animations are turned down when your device asks for reduced motion.</li>
        <li>Question sheets and mark scheme images have text labels for screen readers.</li>
      </ul>

      <h2>Known limitations</h2>
      <ul>
        <li>
          <b>Question sheets are pictures.</b> A screen reader announces each
          sheet as an image, but it cannot read the maths printed inside it. If
          you need a question as text, email us the question ID from the page
          and we will send it to you.
        </li>
        <li>
          <b>Search covers text, not symbols.</b> Search looks for words in the
          question text, chapter name and question number. Some diagrams and
          symbols are not in the text, so they cannot be found by search.
        </li>
        <li>
          <b>Testing is not complete.</b> We have not yet tested with every
          screen reader, browser or device. If something does not work for you,
          please tell us.
        </li>
      </ul>

      <h2>Your display settings</h2>
      <p>
        You can zoom the page with your browser, use your own text and colour
        settings, and switch on reduced motion in your operating system. Inside
        a question, the zoom buttons change the size of the question sheet from
        100% to 200%.
      </p>

      <h2>Feedback</h2>
      <p>
        If you find a barrier, please{" "}
        <Link href="/contact?topic=Accessibility+feedback">contact us</Link> with
        the page and what happened. If you are under 18, ask a parent or
        guardian before you email. We aim to reply within a few days and will
        tell you what we can fix. If you need a question in another format, use
        the same form and include the question ID. You can also email{" "}
        <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.
      </p>
    </PageShell>
  );
}
