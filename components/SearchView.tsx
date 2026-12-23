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

type Status = "loading" | "ready" | "error";

const LIMIT = 80;

function tokensOf(query: string) {
  return query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 2);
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
  const query = draft ?? urlQuery;
  const [items, setItems] = useState<SearchItem[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    fetch("/search-index.json")
      .then((res) => {
        if (!res.ok) throw new Error(`Search list returned ${res.status}`);
        return res.json() as Promise<{ questions: SearchItem[] }>;
      })
      .then((data) => {
        if (!live) return;
        setItems(data.questions ?? []);
        setStatus("ready");
      })
      .catch(() => {
        if (live) setStatus("error");
      });
    return () => {
      live = false;
    };
  }, [attempt]);

  /* A back or forward move replaces the typed draft with the URL value. */
  useEffect(() => {
    const onPop = () => setDraft(null);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const changeQuery = (value: string) => {
    setDraft(value);
    const trimmed = value.trim();
    window.history.replaceState(
      null,
      "",
      trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/search"
    );
  };

  const retry = () => {
    setStatus("loading");
    setAttempt((value) => value + 1);
  };

  const { list, total } = useMemo(() => {
    const tokens = tokensOf(query);
    if (status !== "ready" || tokens.length === 0) return { list: [], total: 0 };
    const matches = items.filter((item) => {
      const haystack = `${item.chapter} ${item.slug.replace(/-/g, " ")} ${item.blurb} question ${
        item.n
      } ${item.text}`.toLowerCase();
      return tokens.every((token) => haystack.includes(token));
    });
    return { list: matches.slice(0, LIMIT), total: matches.length };
  }, [items, query, status]);

  const trimmed = query.trim();
  const searching = tokensOf(query).length > 0;

  return (
    <>
      <section className="shell search-head">
        <p className="eyebrow">Search · Cambridge 4024</p>
        <h1 className="display small">
          Find a <em>question</em>.
        </h1>
        <p className="lede">
          Type a word or phrase from a question. Search looks in the question
          text, the chapter name and description, and the question number.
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
          />
        </form>
      </section>

      <section className="shell search-results" aria-live="polite">
        {status === "loading" && (
          <p className="search-status" role="status">
            Loading the search list…
          </p>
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
            Search all {items.length} questions. Some symbols and diagrams are
            not in the text.
          </p>
        )}
        {status === "ready" && searching && total === 0 && (
          <p className="search-status">
            No questions match “{trimmed}”. Try fewer or different words, or
            search for a chapter name.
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
                <Link key={item.id} href={`/q/${item.id}`} className="qitem">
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
