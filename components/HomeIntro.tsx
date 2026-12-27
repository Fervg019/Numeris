import Link from "next/link";
import { LevelShowcase } from "./LevelShowcase";
import { WaitlistForm } from "./WaitlistForm";

export function HomeIntro({
  totalQuestions,
  totalChapters,
}: {
  totalQuestions: number;
  totalChapters: number;
}) {
  return (
    <>
      <LevelShowcase totalQuestions={totalQuestions} totalChapters={totalChapters} />

      <section className="shell home-waitlist" id="waitlist">
        <div className="waitlist-card">
          <div className="waitlist-copy">
            <h2 className="sect">Waiting for another level?</h2>
            <p className="sect-sub">
              Pick one and we’ll email you when it opens. We won’t use your
              address for anything else. Read the{" "}
              <Link href="/privacy">privacy policy</Link>.
            </p>
          </div>
          <WaitlistForm />
        </div>
      </section>
    </>
  );
}
