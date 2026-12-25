import Link from "next/link";
import { Fragment, type CSSProperties } from "react";
import { WaitlistForm } from "./WaitlistForm";
import { ContinueCard } from "./ContinueCard";

const MR_LETTER_STEP = 28;
const MR_LINE_OFFSET = 60;

/* Mask rise: each line sits in an overflow mask and its letters rise into place. */
function MaskLine({
  words,
  lineIndex,
}: {
  words: { text: string; em?: boolean }[];
  lineIndex: number;
}) {
  let letterIndex = 0;
  return (
    <span className="mr-line">
      {words.map((word, wi) => {
        const letters = Array.from(word.text).map((ch) => {
          const delay = lineIndex * MR_LINE_OFFSET + letterIndex * MR_LETTER_STEP;
          letterIndex += 1;
          return (
            <span
              key={letterIndex}
              className="mr-letter"
              style={{ "--md": `${delay}ms` } as CSSProperties}
            >
              {ch}
            </span>
          );
        });
        return (
          <Fragment key={wi}>
            {wi > 0 ? " " : null}
            <span className="mr-word">{word.em ? <em>{letters}</em> : letters}</span>
          </Fragment>
        );
      })}
    </span>
  );
}

export type PaperSummary = {
  paper: 1 | 2;
  chapters: number;
  questions: number;
  marks: number;
};

type LevelStatus = "live" | "building" | "planned";

type Level = {
  code: string;
  tag: string;
  name: string;
  status: LevelStatus;
  statusLabel: string;
  blurb: string;
  href?: string;
  linkLabel?: string;
};

function buildLevels(totalQuestions: number, totalChapters: number): Level[] {
  const questions = totalQuestions.toLocaleString("en-GB");
  return [
    {
      code: "4024",
      tag: "Cambridge O Level",
      name: "O Level Mathematics",
      status: "live",
      statusLabel: "Live now",
      blurb: `Free to use. ${questions} questions across ${totalChapters} topics, Paper 1 and Paper 2, with hints, step-by-step answers and Mistakes.`,
      href: "/bank",
      linkLabel: "Open the O Level bank →",
    },
    {
      code: "4037",
      tag: "Cambridge O Level",
      name: "Add Maths",
      status: "building",
      statusLabel: "In progress",
      blurb: "The bridge to A Level: deeper algebra, functions, graphs and an introduction to calculus.",
    },
    {
      code: "9709",
      tag: "Cambridge A Level",
      name: "A Level Mathematics",
      status: "building",
      statusLabel: "In progress",
      blurb: "Pure mathematics, mechanics and statistics, practised the same calm way as O Level.",
    },
    {
      code: "9231",
      tag: "Cambridge A Level",
      name: "A Level Further Maths",
      status: "planned",
      statusLabel: "Planned",
      blurb: "Further pure and further mechanics for students who want to go to the top of the ladder.",
    },
  ];
}

const STEPS = [
  {
    no: "01",
    title: "Pick a topic",
    body: "Open the O Level bank, choose Paper 1 or Paper 2, then a chapter. Topics follow the syllabus order, so Number comes first.",
  },
  {
    no: "02",
    title: "Work it out",
    body: "Every question is a clean exam sheet. Write your attempt on paper. Take a hint if you are stuck, then reveal the answer one marking step at a time.",
  },
  {
    no: "03",
    title: "Mark it and move on",
    body: "Rate yourself: Got it, Partly or Missed. Partly and Missed questions wait in Mistakes for a retry, and your place stays saved in this browser.",
  },
];

export function HomeIntro({
  papers,
  chapters,
}: {
  papers: PaperSummary[];
  chapters: { slug: string; title: string }[];
}) {
  const totalQuestions = papers.reduce((sum, p) => sum + p.questions, 0);
  const totalChapters = papers.reduce((sum, p) => sum + p.chapters, 0);
  const levels = buildLevels(totalQuestions, totalChapters);

  return (
    <>
      <section className="shell home-hero">
        <div className="home-copy">
          <p className="eyebrow">Mathematics · O Level to Further</p>
          <h1 className="display hero-title" aria-label="From O Level to Further.">
            <span aria-hidden="true">
              <MaskLine lineIndex={0} words={[{ text: "From" }, { text: "O" }, { text: "Level" }]} />
              <MaskLine lineIndex={1} words={[{ text: "to" }, { text: "Further.", em: true }]} />
            </span>
          </h1>
          <p className="lede">
            O Level Mathematics (4024) is live, and it is free to use: exam-style
            questions with hints, worked answers and a place to retry your
            mistakes. Add Maths, A Level Mathematics and A Level Further Maths
            are next on the same path, still being built.
          </p>
          <div className="hero-actions">
            <Link className="btn" href="/bank">
              Start with O Level
            </Link>
            <Link className="btn ghost" href="#pathway">
              See the path
            </Link>
          </div>
          <p className="home-facts">
            <span><b>{totalQuestions.toLocaleString("en-GB")}</b> O Level questions</span>
            <span><b>{totalChapters}</b> topics</span>
            <span><b>4</b> levels on one path</span>
            <span><b>Free</b> to use</span>
          </p>
        </div>

        <aside className="path-board" aria-label="The numeris pathway">
          <div className="path-board-head">
            <span className="mono">The numeris path</span>
            <span className="path-pill is-live">O Level live</span>
          </div>
          <ol className="path-board-list">
            {levels.map((level, i) => (
              <li
                key={level.code}
                className={`path-node is-${level.status}`}
                style={{ "--d": `${180 + i * 90}ms` } as CSSProperties}
              >
                <span className="path-dot" aria-hidden="true" />
                <span className="path-node-main">
                  <span className="path-code">
                    {level.code} · {level.tag}
                  </span>
                  <span className="path-name">{level.name}</span>
                </span>
                <span className={`path-pill is-${level.status}`}>{level.statusLabel}</span>
              </li>
            ))}
          </ol>
          <p className="path-board-note">
            Only O Level is open today. Add Maths, A Level Maths and Further Maths
            are not completed yet.
          </p>
        </aside>
      </section>

      <ContinueCard chapters={chapters} totalQuestions={totalQuestions} />

      <section className="shell home-section pathway" id="pathway">
        <div className="sect-head" data-reveal>
          <p className="eyebrow">The pathway</p>
          <h2 className="sect">
            Four levels, <em>one path</em>.
          </h2>
          <p className="sect-sub">
            The platform is a work in progress. O Level is live and open. Add
            Maths, A Level Mathematics and A Level Further Maths are in progress,
            built to connect step by step.
          </p>
        </div>
        <ol className="level-list">
          {levels.map((level) => (
            <li key={level.code} className={`level-row is-${level.status}`} data-reveal>
              <span className="level-no">{level.code}</span>
              <div className="level-main">
                <h3>{level.name}</h3>
                <p>{level.blurb}</p>
              </div>
              <span className={`path-pill is-${level.status}`}>{level.statusLabel}</span>
              {level.href ? (
                <Link className="level-link" href={level.href}>
                  {level.linkLabel}
                </Link>
              ) : (
                <span className="level-link is-muted">Not open yet</span>
              )}
            </li>
          ))}
        </ol>
      </section>

      <section className="shell home-section" id="how-it-works">
        <div className="sect-head" data-reveal>
          <p className="eyebrow">Using numeris</p>
          <h2 className="sect">
            How numeris <em>works</em>.
          </h2>
        </div>
        <div className="hiw-grid">
          {STEPS.map((step) => (
            <article key={step.no} className="hiw-step" data-reveal>
              <span className="hiw-no">{step.no}</span>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="shell home-section" id="waitlist">
        <div className="waitlist-card" data-reveal>
          <div className="waitlist-copy">
            <p className="eyebrow">Next levels · Waitlist</p>
            <h2 className="sect">
              Want Add Maths, A Level or <em>Further</em>?
            </h2>
            <p className="sect-sub">
              They are still being built. Choose a level and leave your email,
              and we will tell you when it opens. numeris is free, and we will
              only use your address for that one message.
            </p>
            <p className="waitlist-note">
              See how we handle your email in the{" "}
              <Link href="/privacy">privacy policy</Link>.
            </p>
          </div>
          <WaitlistForm />
        </div>
      </section>

      <section className="shell home-section">
        <div className="home-cta" data-reveal>
          <div>
            <p className="eyebrow">O Level · Free · Live now</p>
            <h2>Start with the paper you are on.</h2>
            <p>
              {totalQuestions.toLocaleString("en-GB")} O Level questions across{" "}
              {totalChapters} topics are ready to practise now, free of charge.
              The levels above are on the way.
            </p>
          </div>
          <Link className="btn on-dark" href="/bank">
            Start practice →
          </Link>
        </div>
      </section>
    </>
  );
}
