"use client";

import { useEffect, useState } from "react";
import { SITE } from "@/lib/site";
import { playSfx } from "@/lib/sound";

const LEVELS = [
  { value: "Add Maths (4037)", label: "Add Maths · 4037" },
  { value: "A Level Mathematics (9709)", label: "A Level Mathematics · 9709" },
  { value: "A Level Further Maths (9231)", label: "Further Maths · 9231" },
];

/** Opens the reader's email app with a waitlist request. Nothing is stored here. */
export function WaitlistForm() {
  const [level, setLevel] = useState(LEVELS[0].value);
  const [email, setEmail] = useState("");
  const [opened, setOpened] = useState(false);

  /* A level card on the home page can pick its level before scrolling here. */
  useEffect(() => {
    const onPick = (event: Event) => {
      const value = (event as CustomEvent<string>).detail;
      if (value && LEVELS.some((item) => item.value === value)) setLevel(value);
    };
    window.addEventListener("numeris:waitlist", onPick);
    return () => window.removeEventListener("numeris:waitlist", onPick);
  }, []);

  const send = (event: React.FormEvent) => {
    event.preventDefault();
    const subject = `Waitlist: ${level}`;
    const body = [
      `Please tell me when ${level} opens on numeris.`,
      "",
      email.trim() ? `My email: ${email.trim()}` : "",
      "I am happy for numeris to email me about this level only.",
      "",
      "Sent from the numeris waitlist.",
    ]
      .filter((line, index, all) => line !== "" || (index > 0 && index < all.length - 1))
      .join("\n");
    playSfx("paper");
    setOpened(true);
    window.location.href = `mailto:${SITE.email}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;
  };

  return (
    <form className="waitlist-form" onSubmit={send}>
      <div className="field">
        <label htmlFor="waitlist-level">Which level?</label>
        <select
          id="waitlist-level"
          value={level}
          onChange={(event) => setLevel(event.target.value)}
        >
          {LEVELS.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="waitlist-email">Your email</label>
        <input
          id="waitlist-email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          autoComplete="email"
          maxLength={120}
          required
        />
      </div>
      <button type="submit" className="btn">
        Email me when it opens
      </button>
      <p className="form-status" role="status" aria-live="polite">
        {opened
          ? `Your email app should open with the request ready. If nothing happened, email ${SITE.email}.`
          : "This opens your email app with a ready-made message. We use your address only to tell you when that level opens."}
      </p>
    </form>
  );
}
