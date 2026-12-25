import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/site";
import { PageShell } from "@/components/PageShell";

export const metadata: Metadata = {
  title: "Privacy policy · numeris",
  description:
    "How numeris handles your data: no accounts, no cookies, no analytics. Progress stays in your browser.",
};

export default function PrivacyPage() {
  return (
    <PageShell
      eyebrow="Legal"
      title="Privacy"
      em="policy."
      meta={`Last updated: ${SITE.updated}`}
      lede="Short version: numeris has no accounts, no cookies and no trackers. Your practice progress stays in your browser."
    >
      <div className="prose-note">
        <p>
          <b>In short.</b> We do not create a profile of you. The site does not
          ask for your name, address or email to use it. Your marks stay on your
          device. We only see your email if you choose to send us one.
        </p>
      </div>

      <h2>Who is responsible</h2>
      <p>
        numeris is a free, independent study site for Cambridge O Level
        Mathematics (4024). For this policy, “we” and “us” mean numeris. You can
        reach us at{" "}
        <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.
      </p>

      <h2>What stays on your device</h2>
      <p>
        The site saves a few small items in your browser so your work is still
        there when you return:
      </p>
      <ul>
        <li>which questions you marked done or Got it;</li>
        <li>which questions you marked Partly or Missed, and your last question;</li>
        <li>your dark or light mode choice and your sound setting;</li>
        <li>for the current tab only, which hint, answer or zoom you have open.</li>
      </ul>
      <p>
        This information is kept in your browser (local storage and session
        storage). It is not sent to us, and we cannot read it. You can clear it
        at any time with <b>Reset progress</b> on the{" "}
        <Link href="/mistakes">Mistakes</Link> page, or by clearing site data in
        your browser.
      </p>

      <h2>Cookies and tracking</h2>
      <p>
        We do not use cookies, advertising, analytics or tracking scripts. We
        do not sell or share personal data. Because there are no tracking
        cookies, the site does not show a cookie banner.
      </p>

      <h2>When you contact us</h2>
      <p>
        The contact form and the waitlist form open your own email app with a
        ready-made message. Nothing is sent to us until you press Send in that
        app. If you email us, or send a waitlist request, we receive your email
        address and whatever you write. We use it only to reply to you and, if
        you asked, to tell you when a level opens. We keep it until we have
        finished that conversation or you ask us to delete it. Our email
        provider processes the message so it can reach us.
      </p>

      <h2>Hosting logs</h2>
      <p>
        The site is hosted by a website hosting provider. Like most hosts, it
        may keep standard technical records such as your IP address, browser
        type, the page you asked for and the time of the request. These records
        are used to run the site and keep it secure. We do not use them to
        identify you or to build a profile.
      </p>

      <h2>Children and young people</h2>
      <p>
        numeris is made for students, including students under 18. You do not
        need to give us any personal data to use the site. If you are under 18
        and want to email us, please ask a parent or guardian first, and do not
        send personal details you do not need to share.
      </p>

      <h2>Your rights</h2>
      <p>
        If you are in the UK or a country with similar data protection laws, you
        have the right to ask what personal data we hold, to ask for a copy, to
        ask us to correct or delete it, and to object to how we use it. To use
        these rights, email{" "}
        <a href={`mailto:${SITE.email}`}>{SITE.email}</a>. We will answer as
        soon as we can. You can also complain to your local data protection
        regulator (in the UK, the Information Commissioner’s Office).
      </p>

      <h2>Changes to this policy</h2>
      <p>
        We may update this page when the site changes, for example if we add
        accounts or email sign-up. The date at the top shows when it last
        changed. If you have a question about this page, please{" "}
        <Link href="/contact">contact us</Link>.
      </p>
    </PageShell>
  );
}
