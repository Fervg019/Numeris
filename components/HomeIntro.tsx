"use client";

import Link from "next/link";
import { motion, type Variants } from "framer-motion";
import { LevelShowcase } from "./LevelShowcase";
import { BOTTOM_EQUATIONS, HERO_GLYPHS } from "@/lib/glyphs";
import { WaitlistForm } from "./WaitlistForm";

const EASE = [0.22, 1, 0.36, 1] as const;

const STAGGER: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } },
};

const REVEAL: Variants = {
  hidden: { opacity: 0, y: 22 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
};

const ROWS = [BOTTOM_EQUATIONS.slice(0, 4), BOTTOM_EQUATIONS.slice(4, 8)];

function Equations({ items }: { items: typeof BOTTOM_EQUATIONS }) {
  return (
    <motion.div className="waitlist-equations" variants={STAGGER} aria-hidden="true">
      {items.map((eq, i) => (
        <motion.span key={eq.t + i} variants={REVEAL}>
          {eq.t}
        </motion.span>
      ))}
    </motion.div>
  );
}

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

      <motion.section
        className="shell home-waitlist"
        id="waitlist"
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.15 }}
        variants={STAGGER}
      >
        <div className="waitlist-glyphs" aria-hidden="true">
          {HERO_GLYPHS.map((glyph, i) => (
            <span
              key={glyph.t + i}
              className="waitlist-glyph"
              style={{ left: glyph.left, top: glyph.top, fontSize: glyph.size }}
            >
              {glyph.t}
            </span>
          ))}
        </div>

        <Equations items={ROWS[0]} />

        <motion.div className="waitlist-card" variants={REVEAL}>
          <div className="waitlist-copy">
            <h2 className="sect">Waiting for another level?</h2>
            <p className="sect-sub">
              Pick one and we’ll email you when it opens. We won’t use your
              address for anything else. Read the{" "}
              <Link href="/privacy">privacy policy</Link>.
            </p>
          </div>
          <WaitlistForm />
        </motion.div>

        <Equations items={ROWS[1]} />
      </motion.section>
    </>
  );
}
