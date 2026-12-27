"use client";

import { useRef } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { LevelShowcase } from "./LevelShowcase";
import { BOTTOM_EQUATIONS, HERO_GLYPHS } from "@/lib/glyphs";
import { WaitlistForm } from "./WaitlistForm";

const ROWS = [BOTTOM_EQUATIONS.slice(0, 4), BOTTOM_EQUATIONS.slice(4, 8)];

const easeOut = (v: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, v)), 3);

function Equations({
  items,
  opacity,
  y,
}: {
  items: typeof BOTTOM_EQUATIONS;
  opacity: MotionValue<number>;
  y: MotionValue<number>;
}) {
  return (
    <motion.div
      className="waitlist-equations"
      style={{ opacity, y }}
      aria-hidden="true"
    >
      {items.map((eq, i) => (
        <span key={eq.t + i}>{eq.t}</span>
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
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "start 0.55"],
  });

  const enter = useTransform(scrollYProgress, easeOut);
  const enterLate = useTransform(scrollYProgress, (v) => easeOut((v - 0.12) / 0.88));

  const topOpacity = useTransform(enter, [0, 1], [0.8, 1]);
  const topY = useTransform(enter, [0, 1], [12, 0]);
  const cardOpacity = useTransform(enter, [0, 1], [0.86, 1]);
  const cardY = useTransform(enter, [0, 1], [16, 0]);
  const bottomOpacity = useTransform(enterLate, [0, 1], [0.78, 1]);
  const bottomY = useTransform(enterLate, [0, 1], [12, 0]);

  return (
    <>
      <LevelShowcase totalQuestions={totalQuestions} totalChapters={totalChapters} />

      <motion.section
        ref={sectionRef}
        className="shell home-waitlist"
        id="waitlist"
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

        <Equations items={ROWS[0]} opacity={topOpacity} y={topY} />

        <motion.div
          className="waitlist-card"
          style={{ opacity: cardOpacity, y: cardY }}
        >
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

        <Equations items={ROWS[1]} opacity={bottomOpacity} y={bottomY} />
      </motion.section>
    </>
  );
}
