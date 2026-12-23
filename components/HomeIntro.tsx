import Link from "next/link";

export type PaperSummary = {
  paper: 1 | 2;
  chapters: number;
  questions: number;
  marks: number;
};

export function HomeIntro({ papers }: { papers: PaperSummary[] }) {
  const totalQuestions = papers.reduce((sum, p) => sum + p.questions, 0);
  const totalChapters = papers.reduce((sum, p) => sum + p.chapters, 0);

  return (
    <>
      <section className="shell home-hero">
        <div className="home-copy">
          <p className="eyebrow">Cambridge O Level · Mathematics 4024</p>
          <h1 className="display">
            Practise one <em>topic</em> at a time.
          </h1>
          <p className="lede">
            A focused question bank for Cambridge O Level Mathematics 4024.
            Every question is set as a clean exam sheet. Work on paper, mark it
            done, and open the answer key when you are ready to check your
            method.
          </p>
          <div className="hero-actions">
            <Link className="btn" href="/bank">
              Browse the question bank
            </Link>
            <Link className="btn ghost" href="#how-it-works">
              How it works
            </Link>
          </div>
          <p className="home-facts">
            <span><b>{totalQuestions.toLocaleString("en-GB")}</b> questions</span>
            <span><b>{totalChapters}</b> chapters</span>
            <span><b>Paper 1</b> and <b>Paper 2</b></span>
          </p>
        </div>

        <div className="home-papers">
          {papers.map((p) => (
            <article className="paper-card" key={p.paper}>
              <span className="mono accent">Paper {p.paper}</span>
              <h2>
                {p.paper === 1
                  ? "Short-answer questions"
                  : "Structured questions"}
              </h2>
              <p>
                {p.paper === 1
                  ? "Quick questions on one topic at a time. Good for daily practice and warm-ups."
                  : "Longer questions that ask for full working and several steps."}
              </p>
              <dl>
                <div>
                  <dt>Chapters</dt>
                  <dd>{p.chapters}</dd>
                </div>
                <div>
                  <dt>Questions</dt>
                  <dd>{p.questions}</dd>
                </div>
                <div>
                  <dt>Marks</dt>
                  <dd>{p.marks.toLocaleString("en-GB")}</dd>
                </div>
              </dl>
              <Link
                className="btn small"
                href={p.paper === 1 ? "/bank#papers" : "/bank?paper=2#papers"}
              >
                Open Paper {p.paper} bank
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="shell home-section" id="how-it-works">
        <h2 className="sect">How it works</h2>
        <div className="steps">
          {[
            [
              "01",
              "Choose a chapter",
              "Pick a paper, then pick a topic. Chapters follow the syllabus order, so Number comes first on Paper 1.",
            ],
            [
              "02",
              "Work on paper",
              "Read the sheet and write a full attempt. Open a hint if you get stuck, then reveal the answer one marking step at a time.",
            ],
            [
              "03",
              "Check your answers",
              "Mark yourself: Got it, Partly or Missed. A tick shows each question you got. The full chapter answer key opens once 5 questions are marked done.",
            ],
          ].map(([n, t, d]) => (
            <div key={n} className="step">
              <span className="mono accent">{n}</span>
              <h3>{t}</h3>
              <p>{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="shell home-section">
        <h2 className="sect">Built for exam practice</h2>
        <div className="home-grid">
          <article className="feature">
            <span className="mono accent">01</span>
            <h3>Clean exam sheets</h3>
            <p>
              Questions look like the printed exam: clear text, diagrams and
              answer spaces. Old paper numbers are removed.
            </p>
          </article>
          <article className="feature">
            <span className="mono accent">02</span>
            <h3>Worked methods</h3>
            <p>
              Each answer includes a short method and mark notes. See where the
              marks are earned, not only the final value.
            </p>
          </article>
          <article className="feature">
            <span className="mono accent">03</span>
            <h3>Progress saved</h3>
            <p>
              Mark each question as you go. Your progress stays in this browser,
              so you can return to the same chapter later.
            </p>
          </article>
        </div>
      </section>
    </>
  );
}
