"use client";

import { useState, useSyncExternalStore } from "react";
import { SITE } from "@/lib/site";
import { playSfx } from "@/lib/sound";

const TOPICS = [
  "General question",
  "Report a question problem",
  "Accessibility feedback",
  "Waitlist for a higher level",
  "Something else",
];

function subscribeLocation(callback: () => void) {
  window.addEventListener("popstate", callback);
  return () => window.removeEventListener("popstate", callback);
}

function searchFromWindow() {
  return window.location.search;
}

/** Builds a mailto link. Nothing is sent until the reader presses Send. */
export function ContactForm() {
  const search = useSyncExternalStore(subscribeLocation, searchFromWindow, () => "");
  const params = new URLSearchParams(search);
  const urlQuestion = params.get("question") ?? "";
  const urlTopic = params.get("topic") ?? "";
  const fallbackTopic = urlQuestion
    ? "Report a question problem"
    : TOPICS.includes(urlTopic)
      ? urlTopic
      : TOPICS[0];

  const [topicDraft, setTopicDraft] = useState<string | null>(null);
  const [questionDraft, setQuestionDraft] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [opened, setOpened] = useState(false);

  const topic = topicDraft ?? fallbackTopic;
  const questionId = questionDraft ?? urlQuestion;

  const send = (event: React.FormEvent) => {
    event.preventDefault();
    const subject = `${topic}${questionId.trim() ? ` · ${questionId.trim()}` : ""}`;
    const lines = [message.trim(), ""];
    if (questionId.trim()) lines.push(`Question ID: ${questionId.trim()}`);
    if (email.trim()) lines.push(`Reply to: ${email.trim()}`);
    lines.push("", "Sent from the numeris contact page.");
    const href = `mailto:${SITE.email}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(lines.join("\n"))}`;
    playSfx("paper");
    setOpened(true);
    window.location.href = href;
  };

  return (
    <form className="contact-form" onSubmit={send}>
      <div className="field">
        <label htmlFor="contact-topic">What is it about?</label>
        <select
          id="contact-topic"
          value={topic}
          onChange={(event) => setTopicDraft(event.target.value)}
        >
          {TOPICS.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="contact-question">Question ID (optional)</label>
        <input
          id="contact-question"
          type="text"
          value={questionId}
          onChange={(event) => setQuestionDraft(event.target.value)}
          placeholder="For example: num-0009"
          autoComplete="off"
          maxLength={40}
        />
        <p className="field-hint">
          In practice, open <b>Report a problem</b> on the question to copy its
          ID.
        </p>
      </div>

      <div className="field">
        <label htmlFor="contact-email">Your email (optional)</label>
        <input
          id="contact-email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="so we can reply"
          autoComplete="email"
          maxLength={120}
        />
      </div>

      <div className="field">
        <label htmlFor="contact-message">Your message</label>
        <textarea
          id="contact-message"
          rows={5}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          maxLength={2000}
          required
        />
      </div>

      <div className="contact-actions">
        <button type="submit" className="btn">
          Open my email app
        </button>
        <a className="btn ghost" href={`mailto:${SITE.email}`}>
          Email {SITE.email}
        </a>
      </div>

      <p className="form-status" role="status" aria-live="polite">
        {opened
          ? `Your email app should open with the message ready. If nothing happened, email ${SITE.email} directly.`
          : "This form opens your own email app. Nothing is sent until you press Send there."}
      </p>
    </form>
  );
}
