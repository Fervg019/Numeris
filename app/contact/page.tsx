import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/site";
import { PageShell } from "@/components/PageShell";
import { ContactForm } from "@/components/ContactForm";

export const metadata: Metadata = {
  title: "Contact · numeris",
  description:
    "Contact numeris about a question problem, accessibility, the waitlist for higher levels or anything else.",
};

export default function ContactPage() {
  return (
    <PageShell
      eyebrow="Contact"
      title="Get in"
      em="touch."
      lede="Found a problem in a question? Want to know when Add Maths or A Level opens? Send us a message."
    >
      <h2>Send a message</h2>
      <p>
        Use the form below. It opens your own email app with the message ready
        to send, so nothing leaves your device until you press Send. You can
        also email <a href={`mailto:${SITE.email}`}>{SITE.email}</a> directly.
      </p>
      <ContactForm />

      <h2>Report a problem in a question</h2>
      <p>
        The fastest way is to open the question, choose <b>Report a problem</b>{" "}
        and copy the question ID. Then paste the ID into the form above and tell
        us what looks wrong, for example a typo in the answer or a missing mark.
      </p>

      <h2>Waitlist for the next levels</h2>
      <p>
        Add Maths (4037), A Level Mathematics (9709) and A Level Further Maths
        (9231) are still being built. You can{" "}
        <Link href="/#waitlist">join the waitlist on the home page</Link>. We
        will only email you about the level you choose.
      </p>

      <h2>How quickly we reply</h2>
      <p>
        numeris is run by a small independent team, so replies usually take a
        few days. If you are under 18, please ask a parent or guardian before
        you email us. Do not send passwords, payment details or other private
        information. Read our <Link href="/privacy">privacy policy</Link> to see
        how we handle your email.
      </p>
    </PageShell>
  );
}
