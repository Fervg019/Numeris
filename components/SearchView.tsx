"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

type SearchItem = {
  id: string;
  n: string;
  slug: string;
  chapter: string;
  paper: 1 | 2;
  marks: number;
  blurb: string;
  text: string;
};

type IndexChapter = {
  slug: string;
  title: string;
  paper: 1 | 2;
  blurb: string;
  questions: [string, string, number, string][];
};

type IndexFile = {
  version?: number;
  chapters?: IndexChapter[];
  questions?: SearchItem[];
};

/* Each question keeps its pre-built, lower-case search text and word list. */
type SearchDoc = SearchItem & { hay: string; words: string[] };

type Status = "loading" | "ready" | "error";

const LIMIT = 80;
const MAX_QUERY = 80;

const SUPERSCRIPT: Record<string, string> = {
  "⁰": "0",
  "¹": "1",
  "²": "2",
  "³": "3",
  "⁴": "4",
  "⁵": "5",
  "⁶": "6",
  "⁷": "7",
  "⁸": "8",
  "⁹": "9",
};

/* So "x²", "x^2" and "x2" all find the same questions. */
function normaliseMath(value: string) {
  return value
    .toLowerCase()
    .replace(/√/g, " sqrt ")
    .replace(/\^\{?\s*(\d+)\s*\}?/g, "$1")
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (ch) => SUPERSCRIPT[ch] ?? ch);
}

function tokensOf(query: string) {
  return normaliseMath(query)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((token) => token.length >= 2 || /[^\x00-\x7F]/.test(token));
}

/* True when two words differ by at most one missing, extra or changed letter. */
function nearWord(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i += 1;
      j += 1;
      continue;
    }
    edits += 1;
    if (edits > 1) return false;
    if (a.length > b.length) i += 1;
    else if (b.length > a.length) j += 1;
    else {
      i += 1;
      j += 1;
    }
  }
  if (i < a.length || j < b.length) edits += 1;
  return edits <= 1;
}

function subscribeLocation(callback: () => void) {
  window.addEventListener("popstate", callback);
  return () => window.removeEventListener("popstate", callback);
}

function queryFromUrl() {
  return new URLSearchParams(window.location.search).get("q") ?? "";
}

export function SearchView() {
  const urlQuery = useSyncExternalStore(subscribeLocation, queryFromUrl, () => "");
  /* The draft keeps what the reader typed, so spaces are not lost. */
  const [draft, setDraft] = useState<string | null>(null);
  const query = draft ?? urlQuery.slice(0, MAX_QUERY);
  const [items, setItems] = useState<SearchDoc[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [attempt, setAttempt] = useState(0);
  const [slowLoading, setSlowLoading] = useState(false);

  useEffect(() => {
    let live = true;
    fetch("/search-index.json")
      .then((res) => {
        if (!res.ok) throw new Error(`Search list returned ${res.status}`);
        return res.json() as Promise<IndexFile>;
      })
      .then((data) => {
        if (!live) return;
        const flat: SearchItem[] = [];
        if (Array.isArray(data.chapters)) {
          for (const chapter of data.chapters) {
            for (const q of chapter.questions) {
              flat.push({
                id: q[0],
                n: q[1],
                slug: chapter.slug,
                chapter: chapter.title,
                paper: chapter.paper,
                marks: q[2],
                blurb: chapter.blurb,
                text: q[3],
              });
            }
          }
        } else if (Array.isArray(data.questions)) {
          flat.push(...data.questions);
        }
        setItems(
          flat.map((item) => {
            const hay = normaliseMath(
              `${item.chapter} ${item.slug.replace(/-/g, " ")} ${item.blurb} question ${
                item.n
              } ${item.text}`
            );
            return {
              ...item,
              hay,
              words: hay.split(/[^\p{L}\p{N}]+/u).filter((word) => word.length >= 3),
            };
          })
        );
        setStatus("ready");
      })
      .catch(() => {
        if (live) setStatus("error");
      });
    return () => {
      live = false;
    };
  }, [attempt]);

  /* Keep loading text off screen for the first 300ms, so a fast load does not flash. */
  useEffect(() => {
    if (status !== "loading") return;
    const timer = window.setTimeout(() => setSlowLoading(true), 300);
    return () => window.clearTimeout(timer);
  }, [status, attempt]);

  /* A back or forward move replaces the typed draft with the URL value. */
  useEffect(() => {
    const onPop = () => setDraft(null);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const changeQuery = (value: string) => {
    const next = value.slice(0, MAX_QUERY);
    setDraft(next);
    const trimmed = next.trim();
    window.history.replaceState(
      null,
      "",
      trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/search"
    );
  };

  const retry = () => {
    setSlowLoading(false);
    setStatus("loading");
    setAttempt((value) => value + 1);
  };

  const { list, total } = useMemo(() => {
    const tokens = tokensOf(query);
    if (status !== "ready" || tokens.length === 0) return { list: [], total: 0 };
    const scored: { item: SearchDoc; exact: number }[] = [];
    for (const item of items) {
      let exact = 0;
      let ok = true;
      for (const token of tokens) {
        if (item.hay.includes(token)) {
          exact += 1;
          continue;
        }
        /* Typo tolerance: a word one letter away also matches, from 4 letters up.
           Compare with the word and with its leading letters, so "quadratc"
           still finds "quadratics". */
        if (
          token.length >= 4 &&
          item.words.some(
            (word) =>
              nearWord(token, word) || nearWord(token, word.slice(0, token.length + 1))
          )
        ) {
          continue;
        }
        ok = false;
        break;
      }
      if (ok) scored.push({ item, exact });
    }
    /* Exact word matches come first; the rest keep their chapter order. */
    scored.sort((a, b) => b.exact - a.exact);
    return {
      list: scored.slice(0, LIMIT).map((entry) => entry.item),
      total: scored.length,
    };
  }, [items, query, status]);

  const trimmed = query.trim();
  const searching = tokensOf(query).length > 0;

  /* One small live message for screen readers instead of the whole result list. */
  const announce =
    status === "loading"
      ? slowLoading
        ? "Loading the search list."
        : ""
      : status === "error"
        ? ""
        : !searching
          ? ""
          : total === 0
            ? "Nothing found. Check the spelling."
            : `${total} ${total === 1 ? "question matches" : "questions match"}.`;

  return (
    <>
      <section className="shell search-head">
        <p className="eyebrow">Search · Cambridge 4024</p>
        <h1 className="display small">
          Find a <em>question</em>.
        </h1>
        <p className="lede" id="search-hint">
          Search by topic, a phrase from the question, or its number.
        </p>
        <form
          className="search-form"
          role="search"
          onSubmit={(event) => event.preventDefault()}
        >
          <label className="sr-only" htmlFor="search-input">
            Search questions
          </label>
          <input
            id="search-input"
            className="search-input"
            type="search"
            value={query}
            onChange={(event) => changeQuery(event.target.value)}
            placeholder="For example: quadratic, probability, standard form"
            autoComplete="off"
            maxLength={MAX_QUERY}
            aria-describedby="search-hint"
          />
        </form>
      </section>

      <section className="shell search-results">
        <p className="sr-only" role="status" aria-live="polite">
          {announce}
        </p>
        {status === "loading" && slowLoading && (
          <p className="search-status">Loading the search list…</p>
        )}
        {status === "error" && (
          <div className="search-status" role="alert">
            <p>The search list could not load. Check your connection, then try again.</p>
            <button type="button" className="btn ghost small" onClick={retry}>
              Try again
            </button>
          </div>
        )}
        {status === "ready" && !searching && (
          <p className="search-status">
            Search all {items.length} questions. Maths symbols such as x², π and
            √ work too. Some diagrams are not in the text.
          </p>
        )}
        {status === "ready" && searching && total === 0 && (
          <p className="search-status">
            Nothing found for “{trimmed}”. Check the spelling, or try a topic name
            such as “surds”.
          </p>
        )}
        {status === "ready" && total > 0 && (
          <>
            <p className="search-status">
              {total} {total === 1 ? "question matches" : "questions match"}.
              {total > LIMIT
                ? ` The first ${LIMIT} are shown. Add another word to narrow the list.`
                : ""}
            </p>
            <div className="qlist">
              {list.map((item) => (
                <Link key={item.id} href={`/q/${item.id}`} prefetch={false} className="qitem">
                  <span className="qtitle">Question {item.n}</span>
                  <span className="qmeta">
                    <span className="search-chapter">
                      {item.chapter} · Paper {item.paper}
                    </span>
                    <span className="qm">
                      {item.marks > 0 ? `${item.marks} marks` : "marks n/a"}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </>
        )}
      </section>
    </>
  );
}
