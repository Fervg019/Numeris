# numeris analytics event plan

Status: plan only. Nothing is wired up today: there is no tracking script and
no event call in the app. The privacy policy statement "no analytics" and the
About page statement "no tracking" are still true. Update the privacy policy
before any tool goes live.

## Goal

Measure whether O Level students start a question, mark it, and come back.
Do not collect names, emails, search text or answer content.

## Tool choice

Use a cookieless, privacy-friendly tool that works on a static site:

- Cloudflare Web Analytics (built into the host, no cookies), or
- GoatCounter / Umami (self-host or free tier, no cookies, no cross-site IDs).

Avoid Google Analytics and ad pixels. With a cookieless, aggregate tool and no
personal data, a cookie banner should not be needed, but confirm with the
provider's terms and update the privacy policy either way.

## Events

Keep these names fixed. Properties are allow-listed; never send free text.

| Event | When | Properties |
| --- | --- | --- |
| `page_view` | Every page load (automatic in most tools) | `path` (no query string except `/search`), `referrer_host` |
| `practice_start` | First "Start with O Level" or "Start practice" click in a session | `from` (home, bank, chapter) |
| `question_view` | Practice page for a question opens | `chapter`, `paper` |
| `hint_open` | Hint opens | `chapter`, `first_visit` (true/false) |
| `answer_open` | Show answer is pressed | `chapter`, `from_hint` (true/false) |
| `question_marked` | Self-mark button pressed | `chapter`, `outcome` (got, partly, missed) |
| `mistakes_view` | Mistakes page shows a list | `count_bucket` (1–2, 3–5, 6+) |
| `search_used` | Search returns results | `result_count_bucket` (0, 1–9, 10–79, 80+), `query_length` only |
| `waitlist_opened` | Waitlist form is submitted to open the mail app | `level` |
| `contact_opened` | Contact form is submitted to open the mail app | `topic` |
| `share_progress` | Share or copy finishes | `method` (shared, copied, fail) |
| `daily_goal_met` | Third different question marked today | none |
| `progress_reset` | Reader confirms Reset progress | none |

Where each call belongs when a tool is added (none of these calls exist yet):

- `practice_start`, `question_view`, `hint_open`, `answer_open`,
  `question_marked`: `components/practice/Practice.tsx` and `HomeIntro.tsx`.
- `mistakes_view`, `share_progress`: `components/MistakesView.tsx`,
  `components/ShareProgress.tsx`.
- `search_used`: `components/SearchView.tsx`.
- `waitlist_opened`, `contact_opened`: `components/WaitlistForm.tsx`,
  `components/ContactForm.tsx`.
- `daily_goal_met`: `lib/daily.ts` in `recordDailyMark`, once on the day the
  count first reaches 3. The count uses different question ids, so a second
  click on the same question does not count again.
- `progress_reset`: `components/ResetProgress.tsx`.

Add one small helper, for example `lib/track.ts`, that calls the provider only
when its script is present and does nothing otherwise. Do not add a backend.

## Questions to answer each week

1. **Start rate**: of visits to home, how many open a question?
2. **Mark rate**: of question views, how many are marked?
3. **Depth**: how many questions are marked in a visit? Target: 3 or more.
4. **Return**: how many readers come back 7 days later? Target: 10% or more.
5. **Mistakes loop**: of readers who mark Partly or Missed, how many open
   Mistakes? Target: 30% or more.
6. **Waitlist intent**: how many waitlist form opens per week, by level?
7. **Search use**: how many searches end with zero results? A high share means
   the wording or the index needs work.

## Review and kill rules

- Review after 4 weeks with at least 50 readers, then every 2 weeks.
- If 7-day return is under 5% twice in a row, change the goal or the reminder
  before adding more content.
- If zero-result searches are above 25%, improve search synonyms first.
- Change one thing at a time and note the date in this file.

## Privacy checks before switching on

- No query text, question IDs, emails or names in any event.
- Respect Do Not Track / Global Privacy Control if the tool supports it.
- Add the tool name and link to `/privacy`, and describe the data as aggregate
  usage counts with no cross-site tracking.
- Keep the event list above as the only data collected.
