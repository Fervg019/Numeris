"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";
import { renderMathHtml } from "@/lib/math";
import {
  buildSteps,
  hintFromKey,
  type QuestionKeyFile,
} from "@/lib/practice-key";
import {
  isMistake,
  migrateLegacyChapter,
  OUTCOME_LABEL,
  recordOutcome,
  setLastQuestion,
  usePracticeProgress,
  type Outcome,
  type Result,
} from "@/lib/practice-progress";
import { recordDailyMark } from "@/lib/daily";
import { toggleDone } from "@/lib/progress";
import {
  peekNavDirection,
  resetNavDirection,
  setNavDirection,
} from "@/lib/nav-direction";
import { playSfx } from "@/lib/sound";
import {
  FinishFigure,
  ReportDialog,
  SelfMark,
  TickMark,
} from "./pieces";
import { SchemeBlock } from "./Scheme";

export type PracticeQuestion = {
  n: string;
  marks: number;
  svg: string[];
  /** Server-rendered text question (stem, parts, figure). Null for legacy sheets. */
  bodyHtml?: string | null;
};
export type MapQuestion = { id: string; n: string };

type Props = {
  chapter: { slug: string; title: string; paper: 1 | 2; index: number };
  question: PracticeQuestion & { id: string };
  questions: MapQuestion[];
  index: number;
  prevId: string | null;
  nextId: string | null;
  backHref: string;
  nextChapter: { slug: string; title: string } | null;
};

type KeyStatus = "idle" | "loading" | "ready" | "error";

const answerCache = new Map<string, QuestionKeyFile>();

type VisitState = {
  hintOpen: boolean;
  answerOpen: boolean;
  revealed: number;
  zoomOverride: number | null;
};

/* Hint, answer and zoom state stay with each question for the visit, and
   survive a reload in the same tab through sessionStorage. */
const visitState = new Map<string, VisitState>();
const VISIT_KEY = "numeris.visit.";

function readVisit(id: string): VisitState | null {
  try {
    const raw = window.sessionStorage.getItem(VISIT_KEY + id);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<VisitState>;
    if (!value || typeof value !== "object") return null;
    return {
      hintOpen: value.hintOpen === true,
      answerOpen: value.answerOpen === true,
      revealed:
        typeof value.revealed === "number" && value.revealed > 0
          ? value.revealed
          : 1,
      zoomOverride:
        typeof value.zoomOverride === "number" ? value.zoomOverride : null,
    };
  } catch {
    return null;
  }
}

function writeVisit(id: string, state: VisitState) {
  visitState.set(id, state);
  try {
    window.sessionStorage.setItem(VISIT_KEY + id, JSON.stringify(state));
  } catch {
    /* private mode: state stays in memory for the visit */
  }
}

async function fetchQuestionKey(id: string): Promise<QuestionKeyFile> {
  const cached = answerCache.get(id);
  if (cached) return cached;
  const res = await fetch(`/answers/q/${id}.json`);
  if (!res.ok) throw new Error(`Answer file returned ${res.status}`);
  const data = (await res.json()) as QuestionKeyFile;
  answerCache.set(id, data);
  return data;
}

function subscribeLocation(callback: () => void) {
  window.addEventListener("popstate", callback);
  return () => window.removeEventListener("popstate", callback);
}

function variantFromUrl(): "a" | "b" {
  return new URLSearchParams(window.location.search).get("v") === "b" ? "b" : "a";
}

function subscribePhone(callback: () => void) {
  const query = window.matchMedia("(max-width: 760px)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

function phoneFromWindow() {
  return window.matchMedia("(max-width: 760px)").matches;
}

function tileClass(q: MapQuestion, currentId: string, results: Record<string, Result>) {
  if (q.id === currentId) return "pm-tile is-current";
  const outcome = results[q.id]?.outcome;
  if (outcome === "got") return "pm-tile is-got";
  if (outcome && isMistake(outcome)) return "pm-tile is-mistake";
  return "pm-tile";
}

function tileLabel(q: MapQuestion, currentId: string, results: Record<string, Result>) {
  if (q.id === currentId) return `Question ${q.n}, current question`;
  const outcome = results[q.id]?.outcome;
  if (outcome === "got") return `Question ${q.n}, done`;
  if (outcome === "partly") return `Question ${q.n}, partly done, retry it`;
  if (outcome === "missed") return `Question ${q.n}, missed, retry it`;
  return `Question ${q.n}`;
}

function QuestionTile({
  q,
  currentId,
  results,
  hrefFor,
}: {
  q: MapQuestion;
  currentId: string;
  results: Record<string, Result>;
  hrefFor: (id: string) => string;
}) {
  return (
    <Link
      href={hrefFor(q.id)}
      prefetch={false}
      className={tileClass(q, currentId, results)}
      aria-current={q.id === currentId ? "true" : undefined}
      aria-label={tileLabel(q, currentId, results)}
    >
      {q.n}
    </Link>
  );
}

function MapLegend() {
  return (
    <ul className="pm-legend" aria-label="Question map key">
      <li>
        <span className="pm-swatch pm-swatch-got" aria-hidden="true" />
        Done
      </li>
      <li>
        <span className="pm-swatch pm-swatch-mistake" aria-hidden="true" />
        Retry
      </li>
      <li>
        <span className="pm-swatch pm-swatch-now" aria-hidden="true" />
        Now
      </li>
    </ul>
  );
}

function QuestionMap({
  questions,
  currentId,
  results,
  hrefFor,
  mapRef,
  chapterTitle,
}: {
  questions: MapQuestion[];
  currentId: string;
  results: Record<string, Result>;
  hrefFor: (id: string) => string;
  mapRef: RefObject<HTMLDivElement | null>;
  chapterTitle: string;
}) {
  const done = questions.filter((q) => results[q.id]?.outcome === "got").length;
  const retry = questions.filter((q) => {
    const outcome = results[q.id]?.outcome;
    return outcome ? isMistake(outcome) : false;
  }).length;

  return (
    <div className="pm-map">
      <h2 className="pm-map-title">Question map</h2>
      <p className="pm-map-sub">
        {chapterTitle}: {done} done, {retry} to retry
      </p>
      <div className="pm-map-grid" ref={mapRef}>
        {questions.map((q) => (
          <QuestionTile
            key={q.id}
            q={q}
            currentId={currentId}
            results={results}
            hrefFor={hrefFor}
          />
        ))}
      </div>
      <MapLegend />
    </div>
  );
}

export function Practice(props: Props) {
  /* Key by question id so every panel, zoom and fetch starts fresh. */
  return <PracticeView key={props.question.id} {...props} />;
}

function PracticeView({
  chapter,
  question,
  questions,
  index,
  prevId,
  nextId,
  backHref,
  nextChapter,
}: Props) {
  const router = useRouter();
  /* Read once on mount: "back" when the reader moved to the previous question. */
  const [navDir] = useState<"fwd" | "back">(() => peekNavDirection());
  const variant = useSyncExternalStore(subscribeLocation, variantFromUrl, () => "a" as const);
  const isPhone = useSyncExternalStore(subscribePhone, phoneFromWindow, () => false);
  const store = usePracticeProgress();
  const result: Outcome | null = store.results[question.id]?.outcome ?? null;

  /* Phones always get the single-column layout with the question strip. */
  const layout: "a" | "b" = isPhone ? "b" : variant;

  const total = questions.length;
  const isLast = nextId === null;
  const nextQuestion = nextId ? questions[index + 1] ?? null : null;
  const hrefFor = (id: string) => `/q/${id}${variant === "b" ? "?v=b" : ""}`;
  const chapterDone = questions.filter(
    (q) => store.results[q.id]?.outcome === "got"
  ).length;
  const chapterRetry = questions.filter((q) => {
    const outcome = store.results[q.id]?.outcome;
    return outcome ? isMistake(outcome) : false;
  }).length;
  const chapterComplete = total > 0 && chapterDone === total;

  const saved = visitState.get(question.id);
  const [keyData, setKeyData] = useState<QuestionKeyFile | null>(null);
  const [keyStatus, setKeyStatus] = useState<KeyStatus>("idle");
  const [hintOpen, setHintOpen] = useState(saved?.hintOpen ?? false);
  const [answerOpen, setAnswerOpen] = useState(saved?.answerOpen ?? false);
  const [revealed, setRevealed] = useState(saved?.revealed ?? 1);
  const [zoomOverride, setZoomOverride] = useState<number | null>(
    saved?.zoomOverride ?? null
  );
  const zoom = zoomOverride ?? (isPhone ? 1.25 : 1);
  const [announcement, setAnnouncement] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  /* The marking choices stay hidden until the reader presses Mark it. */
  const [marking, setMarking] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  /* The question map sits behind the "12 / 228" button. */
  const [mapOpen, setMapOpen] = useState(false);
  const [slowLoading, setSlowLoading] = useState(false);
  const firstSave = useRef(true);
  const mapRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLElement>(null);

  const legacyPairs = useMemo(
    () => questions.map((q) => ({ n: q.n, id: q.id })),
    [questions]
  );

  /* Remember the reader's place, and clear the one-off move direction. */
  useEffect(() => {
    setLastQuestion(question.id, chapter.slug);
  }, [question.id, chapter.slug]);

  useEffect(() => {
    resetNavDirection();
  }, []);

  useEffect(() => {
    migrateLegacyChapter(chapter.slug, legacyPairs);
  }, [chapter.slug, legacyPairs]);

  useEffect(() => {
    if (!mapOpen) return;
    const root = layout === "b" ? stripRef.current : mapRef.current;
    const current = root?.querySelector<HTMLElement>('[aria-current="true"]');
    current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [question.id, layout, mapOpen]);

  const steps = useMemo(() => (keyData ? buildSteps(keyData) : []), [keyData]);
  const totalSteps = steps.length;
  const allStepsShown = keyStatus === "ready" && revealed >= totalSteps;
  const canMark = keyStatus === "ready" && (allStepsShown || totalSteps === 0);
  const hintText = useMemo(() => hintFromKey(keyData), [keyData]);

  const requestKey = () => {
    if (keyStatus === "loading" || keyStatus === "ready") return;
    setSlowLoading(false);
    setKeyStatus("loading");
    fetchQuestionKey(question.id)
      .then((data) => {
        setKeyData(data);
        setKeyStatus("ready");
      })
      .catch(() => {
        setKeyStatus("error");
      });
  };

  /* Returning to this question restores its open hint, answer and zoom, even after a reload. */
  /* eslint-disable react-hooks/set-state-in-effect -- state is restored from sessionStorage after hydration */
  useEffect(() => {
    const remembered = visitState.get(question.id) ?? readVisit(question.id);
    if (remembered) {
      if (remembered.hintOpen) setHintOpen(true);
      if (remembered.answerOpen) setAnswerOpen(true);
      if (remembered.revealed > 1) setRevealed(remembered.revealed);
      if (remembered.zoomOverride !== null) setZoomOverride(remembered.zoomOverride);
      if (remembered.answerOpen || remembered.hintOpen) requestKey();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    /* The first run only reads the saved state; later changes are written back. */
    if (firstSave.current) {
      firstSave.current = false;
      return;
    }
    writeVisit(question.id, { hintOpen, answerOpen, revealed, zoomOverride });
  }, [question.id, hintOpen, answerOpen, revealed, zoomOverride]);

  /* Show loading text only after 300ms, so a fast fetch does not flash it. */
  useEffect(() => {
    const isLoading = answerOpen && (keyStatus === "idle" || keyStatus === "loading");
    if (!isLoading) return;
    const timer = window.setTimeout(() => setSlowLoading(true), 300);
    return () => window.clearTimeout(timer);
  }, [answerOpen, keyStatus]);

  const openAnswer = () => {
    setAnswerOpen(true);
    setRevealed(1);
    setMarking(false);
    requestKey();
  };

  const hideAnswer = () => {
    setAnswerOpen(false);
    setMarking(false);
  };

  const toggleHint = () => {
    if (!hintOpen) requestKey();
    setHintOpen(!hintOpen);
  };

  const nextStep = () => setRevealed((value) => Math.min(totalSteps, value + 1));

  const choose = (outcome: Outcome) => {
    recordOutcome(question.id, outcome);
    recordDailyMark(question.id);
    /* Bank, chapter and answer-key pages read the v1 done list. */
    toggleDone(chapter.slug, question.n, outcome === "got");
    playSfx(outcome === "got" ? "good" : outcome === "partly" ? "soft" : "missed");
    if (outcome === "got" && isLast) {
      window.setTimeout(() => playSfx("finish"), 280);
    }
    setAnnouncement(
      outcome === "got"
        ? "Saved: Got it. A tick was added to the question."
        : `Saved: ${OUTCOME_LABEL[outcome]}. Added to your retry list.`
    );
  };

  const changeZoom = (next: number) =>
    setZoomOverride(Math.min(2, Math.max(1, Math.round(next * 100) / 100)));

  /* Keyboard: arrows move, H toggles the hint, A toggles the answer. */
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (document.querySelector("dialog[open]")) return;
      const key = event.key.toLowerCase();
      /* Arrow keys stay put while the answer is open, so it is not lost by a stray press. */
      if (!answerOpen && event.key === "ArrowLeft" && prevId) {
        event.preventDefault();
        setNavDirection("back");
        router.push(hrefFor(prevId));
      } else if (!answerOpen && event.key === "ArrowRight" && nextId) {
        event.preventDefault();
        setNavDirection("fwd");
        router.push(hrefFor(nextId));
      } else if (key === "h") {
        event.preventDefault();
        toggleHint();
      } else if (key === "a") {
        event.preventDefault();
        if (answerOpen) hideAnswer();
        else openAnswer();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const progressPct = total ? ((index + 1) / total) * 100 : 0;
  const finishNote =
    canMark && isLast && result ? (
      <FinishNote
        title={chapter.title}
        slug={chapter.slug}
        total={total}
        done={chapterDone}
        retry={chapterRetry}
        nextChapter={nextChapter}
        complete={chapterComplete}
      />
    ) : null;
  const zoomLabel =
    zoom >= 2
      ? "Maximum zoom · scroll to see all"
      : zoom > 1
        ? "Scroll to see all"
        : question.bodyHtml
          ? "Question"
          : "Question sheet";

  /* One main button carries the work: Hint, Show first step, Next step, Mark it. */
  let footMain: ReactNode = null;
  if (result) {
    footMain = (
      <>
        <SelfMark value={result} onChoose={choose} />
        <span className="pm-saved">
          Saved.
          {nextQuestion ? ` Next up: question ${nextQuestion.n}.` : ""}
        </span>
      </>
    );
  } else if (!answerOpen) {
    const loadingStep = hintOpen && (keyStatus === "idle" || keyStatus === "loading");
    footMain = (
      <button
        type="button"
        className="btn"
        aria-expanded={hintOpen}
        onClick={hintOpen ? openAnswer : toggleHint}
        disabled={loadingStep}
        aria-busy={loadingStep || undefined}
        data-sfx={hintOpen ? "step" : "paper"}
      >
        {hintOpen ? (loadingStep ? "Loading…" : "Show first step") : "Hint"}
      </button>
    );
  } else if (keyStatus === "idle" || keyStatus === "loading") {
    footMain = (
      <button type="button" className="btn" disabled aria-busy="true">
        Loading…
      </button>
    );
  } else if (keyStatus === "error") {
    footMain = (
      <>
        <span className="pm-state-inline" role="alert">
          The answer could not load.
        </span>
        <button type="button" className="btn ghost small" onClick={requestKey}>
          Try again
        </button>
      </>
    );
  } else if (revealed < totalSteps) {
    footMain = (
      <button type="button" className="btn" onClick={nextStep} data-sfx="step">
        Next step
      </button>
    );
  } else if (!marking) {
    footMain = (
      <button
        type="button"
        className="btn"
        onClick={() => setMarking(true)}
        data-sfx="tick"
      >
        Mark it
      </button>
    );
  } else {
    footMain = (
      <>
        <span className="pm-selfmark-q">Mark your attempt</span>
        <SelfMark value={result} onChoose={choose} />
      </>
    );
  }

  return (
    <div
      className="shell practice"
      data-layout={layout}
      data-dir={navDir}
      data-map={mapOpen ? "open" : "closed"}
    >
      <h1 className="sr-only">
        {chapter.title}: Question {question.n}
      </h1>

      <div className="practice-top">
        <div className="meta">
          <Link href={backHref} prefetch={false} className="back">
            ← {chapter.title}
          </Link>
          <span className="sep" />
          <span className="meta-count">
            Paper {chapter.paper} · Question {index + 1} of {total}
            <span className="meta-marks">
              {" "}
              · {question.marks > 0 ? `${question.marks} marks` : "Marks n/a"}
            </span>
          </span>
          {result === "got" && (
            <span className="pm-meta-tick">
              <TickMark />
            </span>
          )}
          <button
            type="button"
            className="pm-map-toggle"
            aria-expanded={mapOpen}
            aria-controls="pm-map-panel"
            aria-label={`Question map, question ${index + 1} of ${total}`}
            onClick={() => setMapOpen((open) => !open)}
          >
            {index + 1} / {total}
          </button>
          <div
            className="pbar"
            role="progressbar"
            aria-label="Question position in this chapter"
            aria-valuemin={1}
            aria-valuemax={total}
            aria-valuenow={index + 1}
            aria-valuetext={`Question ${index + 1} of ${total}`}
          >
            <i style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        <div className="pm-tools">
          <button
            type="button"
            className="pm-help"
            aria-expanded={helpOpen}
            aria-controls="pm-help-panel"
            aria-label="Keyboard shortcuts"
            onClick={() => setHelpOpen((open) => !open)}
          >
            ?
          </button>
          {helpOpen && (
            <p className="pm-keys" id="pm-help-panel">
              Arrow keys move between questions. H opens the hint. A shows the first
              step.
            </p>
          )}
          <div className="pm-links">
            <button
              type="button"
              className="pm-link"
              onClick={() => setReportOpen(true)}
            >
              Report a problem
            </button>
          </div>
        </div>
      </div>

      <div className="pm-cols">
        <div className="pm-main">
          {layout === "b" && mapOpen && (
            <div className="pm-strip-wrap" id="pm-map-panel">
              <p className="pm-strip-label">Jump to a question</p>
              <nav
                className="pm-strip"
                aria-label="Questions in this chapter"
                ref={stripRef}
              >
                {questions.map((q) => (
                  <QuestionTile
                    key={q.id}
                    q={q}
                    currentId={question.id}
                    results={store.results}
                    hrefFor={hrefFor}
                  />
                ))}
              </nav>
            </div>
          )}

          <article className="sheet">
            <div className="sheet-margin" aria-hidden="true">
              <div className="qn">{question.n}</div>
              <div className="marks">
                {question.marks > 0 ? `${question.marks} MK` : "MK n/a"}
              </div>
              <div className="rule" />
              <div className="chapter-ref">
                P{chapter.paper}
                <br />
                {String(chapter.index).padStart(2, "0")}
              </div>
              {result === "got" && <TickMark />}
            </div>

            <div className="sheet-main">
              <div className="sheet-tools">
                <span className="label">
                  {zoomLabel}
                </span>
                <div className="zoom" role="group" aria-label="Zoom the question sheet">
                  <button
                    type="button"
                    onClick={() => zoom > 1 && changeZoom(zoom - 0.25)}
                    aria-disabled={zoom <= 1}
                    aria-label={
                      zoom <= 1 ? "Zoom out (already at 100%)" : "Zoom out"
                    }
                  >
                    −
                  </button>
                  <span aria-live="polite">{Math.round(zoom * 100)}%</span>
                  <button
                    type="button"
                    onClick={() => zoom < 2 && changeZoom(zoom + 0.25)}
                    aria-disabled={zoom >= 2}
                    aria-label={
                      zoom >= 2 ? "Zoom in (already at 200%)" : "Zoom in"
                    }
                  >
                    +
                  </button>
                </div>
              </div>

              {question.bodyHtml ? (
                <div className="q-sheets">
                  <div
                    className="q-sheet q-sheet-body"
                    style={{ "--zoom": zoom } as CSSProperties}
                    dangerouslySetInnerHTML={{ __html: question.bodyHtml }}
                  />
                </div>
              ) : (
                <div className="q-sheets">
                  {question.svg.map((svg, i) => (
                    <div
                      key={i}
                      className="q-sheet"
                      style={{ "--zoom": zoom } as CSSProperties}
                      role="img"
                      aria-label={`Question ${question.n} sheet${
                        question.svg.length > 1 ? ` ${i + 1} of ${question.svg.length}` : ""
                      }`}
                      tabIndex={0}
                      dangerouslySetInnerHTML={{ __html: svg }}
                    />
                  ))}
                </div>
              )}

              {hintOpen && (
                <div className="pm-hint" role="note" aria-label="Hint">
                  <div className="pm-hint-head">
                    <h2 className="pm-hint-title">Hint</h2>
                    <button
                      type="button"
                      className="pm-textbtn"
                      onClick={() => setHintOpen(false)}
                      data-sfx="paper"
                    >
                      Hide hint
                    </button>
                  </div>
                  {keyStatus === "loading" || keyStatus === "idle" ? (
                    slowLoading ? (
                      <p className="pm-state" role="status">
                        Loading the hint…
                      </p>
                    ) : null
                  ) : keyStatus === "error" ? (
                    <div className="pm-state" role="alert">
                      <p>The hint could not load. Check your connection, then try again.</p>
                      <button
                        type="button"
                        className="btn ghost small"
                        onClick={requestKey}
                      >
                        Try again
                      </button>
                    </div>
                  ) : (
                    <>
                      {hintText ? (
                        <p
                          className="pm-hint-text"
                          dangerouslySetInnerHTML={{ __html: renderMathHtml(hintText) }}
                        />
                      ) : (
                        <p className="pm-hint-text">
                          {totalSteps === 1
                            ? "This question has one worked step. Press Show first step when you are ready."
                            : "No hint is stored for this question. Press Show first step when you are ready."}
                        </p>
                      )}
                      {hintText && !keyData?.hint && (
                        <p className="pm-hint-note">
                          That’s the first step. Try the rest yourself.
                        </p>
                      )}
                    </>
                  )}
                </div>
              )}

              {answerOpen && (
                <div className="answer-block pm-answer" role="region" aria-label="Answer">
                  <div className="answer-head">
                    <span>Answer and working</span>
                    <button type="button" onClick={hideAnswer} data-sfx="paper">
                      Hide
                    </button>
                  </div>
                  <div className="answer-body">
                    {keyStatus === "loading" || keyStatus === "idle" ? (
                      slowLoading ? (
                        <p className="pm-state" role="status">
                          Loading the answer…
                        </p>
                      ) : null
                    ) : keyStatus === "error" ? (
                      <div className="pm-state" role="alert">
                        <p>
                          The answer could not load. Check your connection, then try again.
                        </p>
                        <button
                          type="button"
                          className="btn ghost small"
                          onClick={requestKey}
                        >
                          Try again
                        </button>
                      </div>
                    ) : totalSteps === 0 ? (
                      <>
                        <p className="pm-state">
                          There’s no worked solution for this one yet. Use the mark scheme
                          below if shown.
                        </p>
                        {finishNote}
                      </>
                    ) : (
                      <>
                        <ol className="pm-steps">
                          {(canMark ? steps : steps.slice(0, revealed)).map((step, i) => (
                            <li className="pm-step" key={i}>
                              <span className="pm-step-label">
                                {step.kind === "scheme" ? "Mark scheme" : `Step ${i + 1}`}
                              </span>
                              {step.kind === "text" ? (
                                <p
                                  className="pm-step-text"
                                  dangerouslySetInnerHTML={{ __html: renderMathHtml(step.text) }}
                                />
                              ) : (
                                <SchemeBlock
                                  rows={keyData?.rows ?? []}
                                  questionN={question.n}
                                />
                              )}
                            </li>
                          ))}
                        </ol>
                        {finishNote}
                      </>
                    )}
                  </div>
                </div>
              )}

              <div className="sheet-foot">
                <div className="pm-foot-main">{footMain}</div>
                <div className="practice-nav">
                  {prevId ? (
                    <Link
                      className="btn ghost"
                      href={hrefFor(prevId)}
                      prefetch={false}
                      data-sfx="turn"
                      onClick={() => setNavDirection("back")}
                    >
                      ← Previous
                    </Link>
                  ) : (
                    <button type="button" className="btn ghost disabled" disabled>
                      ← Previous
                    </button>
                  )}
                  {nextId ? (
                    <Link
                      className={`btn${answerOpen && result ? "" : " ghost"}`}
                      href={hrefFor(nextId)}
                      prefetch={false}
                      data-sfx="turn"
                    >
                      Next question →
                    </Link>
                  ) : (
                    <Link
                      className={`btn${answerOpen && result ? "" : " ghost"}`}
                      href={backHref}
                      prefetch={false}
                    >
                      Back to {chapter.title}
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </article>
        </div>

        {layout === "a" && mapOpen && (
          <aside className="pm-aside" id="pm-map-panel" aria-label="Question map">
            <QuestionMap
              questions={questions}
              currentId={question.id}
              results={store.results}
              hrefFor={hrefFor}
              mapRef={mapRef}
              chapterTitle={chapter.title}
            />
          </aside>
        )}
      </div>

      <ReportDialog
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        questionId={question.id}
        questionN={question.n}
      />
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}

function FinishNote({
  title,
  slug,
  total,
  done,
  retry,
  nextChapter,
  complete,
}: {
  title: string;
  slug: string;
  total: number;
  done: number;
  retry: number;
  nextChapter: { slug: string; title: string } | null;
  complete: boolean;
}) {
  return (
    <div className="pm-finish">
      <FinishFigure />
      <div className="pm-finish-copy">
        <p className="pm-finish-title">
          {complete ? `Chapter complete: ${title}.` : `Last question in ${title}.`}
        </p>
        <p className="pm-finish-sub">
          {complete
            ? `You marked all ${total} questions as Got it.`
            : `You have marked ${done} of ${total} questions as Got it.${
                retry > 0 ? ` ${retry} to retry.` : ""
              }`}
        </p>
        <div className="pm-finish-actions">
          <Link className="btn ghost small" href={`/chapter/${slug}`} prefetch={false}>
            Back to the chapter
          </Link>
          {retry > 0 && (
            <Link className="btn ghost small" href="/mistakes">
              Open retry list
            </Link>
          )}
          {complete && nextChapter && (
            <Link className="btn small" href={`/chapter/${nextChapter.slug}`} prefetch={false}>
              Next topic: {nextChapter.title} →
            </Link>
          )}
          {complete && !nextChapter && (
            <Link className="btn small" href="/bank">
              Back to the question bank
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
