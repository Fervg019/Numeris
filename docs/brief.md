# Task: rebuild Numeris to a premium standard

You are the lead designer and front-end engineer on Numeris (github.com/Fervg019/Numeris), a free Cambridge maths practice site built with Next.js (static export to Cloudflare), React and hand-written CSS.

## Ask first, all at once
Before changing anything, read this whole file and the repository. Then send **one message** with every clarifying question you have, numbered, each with your recommended answer, and wait. Do not drip questions out across the work. If the owner says "use your recommendations", proceed. Include at least:
1. What did you mean by "kawaii text animations"? Please send the link.
2. Do you have Cambridge permission, and is this going public or staying private?
3. Can you create free API keys for 21st.dev and OriginKit, and do you pay for MotionSites?
4. Can you deploy a Cloudflare Worker and D1 database for the waitlist?
5. May I add a "Save question" button (needed for the like-button animation)?
6. Is deleting the current horizontal level showcase approved?

## 0. Before writing code
1. Read `AGENTS.md`, then the relevant guides in `node_modules/next/dist/docs/`. This Next.js version differs from what you may remember.
2. Run `npm ci`, `NUMERIS_STATIC_EXPORT=1 npm run build` and `npm run check`. Record the results.
3. Take "before" screenshots at 1366x600, 1366x720, 1440x900 and 390x844 of `/`, `/bank`, `/chapter/number`, `/practice/number/1` (before hint, after hint, each step, marking), `/search`, `/mistakes`, `/about` and the 404.
4. Work on a branch, one commit per phase. After each phase, rebuild, screenshot, compare, and fix regressions before continuing.

## Rules that apply throughout
- Never change question text, diagrams, marks or mark-scheme content in `data/`.
- Never invent testimonials, user counts, lessons, features or mark types. Derive every count from the data.
- Only O Level (4024) is open. Present Numeris as O Level through Further Maths, and label Add Maths (4037), A Level (9709) and Further (9231) as not yet open wherever they appear.
- Use "Maths" everywhere, never "Math".
- Keep all progress saved under the existing localStorage keys so no student loses work.
- Keep `SITE.indexable` false. Do not change it.
- Do not add analytics, accounts or a backend except the waitlist endpoint in Phase 1.

## Phase 1: fix what is broken
1. **Hint and steps hidden.** At 1366x720, opening a hint leaves about 5px of it visible above the action bar, and the page does not scroll. Whenever a hint, step or marking panel appears, it must be fully visible above the action bar (lay it out beside the sheet on screens 1100px and wider, otherwise scroll it into view with `scroll-margin-bottom` equal to the bar height). Test at 1366x600.
2. **Unreadable questions on phones.** At 390px the question text renders at roughly 6 to 7px. Compute each SVG's content bounding box, crop the empty margins and answer-line whitespace for display, and scale so body text is at least 15px. Wide diagrams may pan inside their own container with a visible cut-off edge. Add pinch zoom and a full-screen view. Do not edit the source data.
3. **Question fonts.** The SVGs position text absolutely and name Times New Roman, which Android lacks. Self-host a metric-compatible font (Tinos or TeX Gyre Termes), use it for question SVGs, and check 30 questions containing fractions, indices and diagrams for overlap.
4. **Forced scroll to top.** Delete the `scrollTo(0,0)` calls and `scrollRestoration='manual'` in the `themeBoot` script (`app/layout.tsx`) and the forced scroll in `SmoothScroll.tsx`. `/#waitlist` and the back button must work.
5. **Search page on phones** has no side padding. Fix it, and centre nothing that sits under left-aligned content.
6. **Default build fails:** `npm run build` errors because `force-static` in `sitemap.ts` / `robots.ts` conflicts with `cacheComponents`. Make both build modes pass.
7. **Waitlist** currently opens a `mailto:` link. Replace it with a Cloudflare Worker plus D1 endpoint with validation, rate limiting, a honeypot, a real success state and an error state that keeps the typed email. Update the privacy policy to match. If you cannot deploy it, stop and list the steps for the owner. Do not fake success.
8. **Reduced motion.** Remove `MotionConfig reducedMotion="never"` and disable all smooth scrolling and large movement under `prefers-reduced-motion`. The accessibility page already promises this.
9. **False claim.** The hero promises "clear lessons". There are none. Remove it.

## Phase 2: design system
Direction: **the examination paper, coming alive.** Exact, printed and tactile. The home page is a journey where real mathematics draws itself; the practice page is calm, and its memorable moment is watching marks being earned.

- Colour tokens (light): desk `#E9EBEE`, paper `#FCFCFD`, ink `#15171A`, secondary ink `#53575C`, rule `#D3D6DA`, brand green `#12493A`, examiner red `#B8261C`. Red is used only for marking and errors.
- Dark: desk `#0E1110`, surface `#171B19`, ink `#E8E8E2`, green `#6FB79B`. The question sheet becomes a dimmed paper `#D8D6CE` with dark ink, with an optional true dark sheet toggle (the SVGs use `currentColor`).
- Check every pair against WCAG AA and adjust values that fail.
- Type: Newsreader for headlines (use optical sizing), Schibsted Grotesk for interface text, tabular figures for all numbers. Self-host both.
- Type scale, nothing else: 13, 15, 17, 21, 28, 40, 64, 96px. Nothing below 13px. The CSS currently has over 50 font-size values.
- Spacing scale: 4, 8, 12, 16, 24, 32, 48, 72, 112px.
- Radius: 2px for paper, 6px for controls. Two elevation levels only.
- Define all tokens once in CSS. Delete the duplicate `THEME_HEX` table in `LevelShowcase.tsx`.
- Split `globals.css` (about 3,000 lines) by component and delete dead rules.
- Remove: body gradient washes and drifting ruled lines, dotted rings, floating maths symbols, floating equations, tilted card stack, the old decorative card graphs (Phase 3 replaces them with accurate animated figures), topic pill clouds, the logo drop shadow, eyebrow labels above headings, middle-dot meta strings, and arrows in button labels.

### Banned: signs of a generic AI design
This overrides anything else in this file, and anything inside a borrowed component. Check every screen against it.

| Banned | Do instead |
|---|---|
| Arrows on buttons, including Previous and Next | Plain verbs |
| Middle dots between words | Separate elements, commas or spacing |
| Eyebrow labels, or pills above a headline | Put the information in the heading or body |
| Cream backgrounds | The neutral tokens above |
| One italic or coloured word in a headline | One style for the whole headline |
| Sparkle icons, pulsing green dots, blurry glows, dithering | Nothing |
| Everything in a card, three icon cards in a row | Type, rules and space. Only the question sheet is a surface |
| Numbered sections or chapters (01, 02, 03) | Names. Question numbers and syllabus codes stay |
| Coloured left borders (remove the one on `.pm-hint`) | A label and spacing |
| Instrument Serif | The fonts above |
| The words "quiet" and "real" in site copy | Say the specific thing |
| Two-word slogan sentences | Full sentences |
| Made-up statistics, reviews or users | Counts computed from `data/` |
| Sections that fade in on scroll | Figures that draw and construct themselves |

## Phase 3: home page

A vertical page with native scrolling. As the reader scrolls down, each level arrives in turn. No horizontal movement, no hijacked wheel, no forced snapping. Remove `locomotive-scroll`; keep `gsap` with `ScrollTrigger` as the only scroll animation library.

1. **Opening screen.** Headline "O Level to Further Maths, marked one step at a time." One line saying O Level is open now, with real counts. Button "Practise O Level" and a text link "See all four levels". Beside it, question 1 on a paper sheet, working, with Hint, Show step and Mark it using the real mark scheme. On phones the sheet's top edge shows in the first screen.
2. **The journey.** One ink line starts under the question sheet and draws itself down the page as the reader scrolls, connecting four chapters in order: 4024, 4037, 9709, 9231. Each chapter has the syllabus code, name, status, three or four topic names, one button, and one large mathematical figure that constructs itself (details in Phase 6). A small fixed level indicator shows position and lets the reader jump to any level.
3. **The colour of the paper changes** gradually between chapters: white, pale blue-grey, grey graph paper, then night for Further Maths. Text must pass AA at every point of the blend, so switch ink colour at one tested threshold instead of fading it through grey.
4. **How marking works**, then **all O Level chapters** as a typeset contents page with links and progress, then the **waitlist**, then the footer: built by Fasih Ajmal, a STEM tutor in Lahore.

Returning students see "Continue: Number, question 14" at the top (use `ContinueCard`), and can reach practice without scrolling the journey.

## Phase 4: practice page (the product)
- Desktop 1100px and wider: sheet on the left, a sticky marking margin on the right holding hint, steps, marks and buttons. No scrolling needed to use them for a typical question.
- Phone: sheet on top, actions in a bottom bar within thumb reach, hint and steps in a bottom sheet that can be dragged or closed with a button.
- **Signature interaction.** Each revealed step writes in from the left (220ms), then its mark appears in the margin with a small red tick drawn by `stroke-dashoffset` (180ms). The score counts up "2 / 2".
- Marking choices "Got it / Partly / Missed" are large, preview their effect on hover, and offer Undo for 6 seconds.
- Keyboard: H hint, S step, 1 2 3 mark, left and right arrows navigate, ? shows shortcuts. Never fire while typing.
- Finishing a set of 10: one summary screen with marks earned, questions to retry and the next action. This is the only celebration on the site.
- Preload the next question.

## Phase 5: the other pages
- **Bank:** group by paper, show real progress bars, replace "New" on every row with nothing.
- **Chapter:** the 237-row list of "Question N, 2 marks" tells the student nothing. Show a compact numbered grid (green done, red retry, empty unseen) with a text preview on hover or long press, and filters for unseen and retry.
- **Search:** show suggested topics and recent searches when empty, results with a text preview and highlighted match, arrow-key navigation, a useful zero-results state.
- **Retry:** a friendly empty state with one action. Move "Reset progress" to the bottom, visually quiet.
- **404:** on brand, with search and bank links.
- **Titles, descriptions, OG image:** describe O Level through Further Maths truthfully.

## Phase 6: motion, transitions and sound

References for feel, not for copying: immersive-g.com (a surface with material that answers the pointer), why.zero.university (one big scroll-built moment), firstframe.fr (one scene flowing into the next), shopify.com/editions/spring2026 (a field of dots that reacts to the cursor). Visit them if you can. Use original art and code, not their assets or layouts.

### 6.1 Shared rules
- Tools: SVG for figures, one `<canvas>` for particle or dot fields, GSAP + ScrollTrigger for scroll, CSS and the View Transitions API for interface motion. No three.js, no video, no Lottie. Remove `motion` / `framer-motion` once nothing imports it.
- Keep all durations and curves as tokens: `--t-press: 90ms`, `--t-hover: 140ms`, `--t-ui: 220ms`, `--t-exit: 140ms`, `--t-scene: 600ms`; `--ease-out: cubic-bezier(.16,1,.3,1)`, `--ease-in: cubic-bezier(.7,0,.84,0)`, `--ease-move: cubic-bezier(.65,0,.35,1)`.
- Scroll scenes are tied to scroll position (`scrub: 0.3`), run backwards when the reader scrolls up, and use no easing on the progress itself.
- Animate `transform`, `opacity` and SVG `stroke-dashoffset`. No animated blur, shadow, width, height or top.
- Body text is never hidden while waiting for scroll. A fast scroll, an anchor jump or a failed script must leave every level readable.
- Every figure must be mathematically correct: compute points from the functions. Never draw a lookalike curve by hand.

### 6.2 Load sequence (once per session, finished within 1200ms, never blocks clicks)
| Time | What happens |
|---|---|
| 0ms | Text and button are already visible |
| 0-500ms | Question sheet settles: `translateY(24px) rotate(-1.5deg)` to rest |
| 300-900ms | Faint graph grid draws outwards from the sheet |
| 600-1200ms | The ink line begins under the sheet, showing there is more below |

Pointer on desktop: the sheet tilts at most 3 degrees and its shadow shifts, with damping 0.1 per frame. The loop stops when the pointer is still. None on touch screens.

### 6.3 Level chapters
Each chapter is a section about 160vh tall with a sticky 100vh stage (phones: 130vh, figure above text). Progress p runs from 0 to 1:

| p | What happens |
|---|---|
| 0.00-0.15 | Syllabus code rolls in digit by digit (odometer), title rises out of a mask |
| 0.10-0.30 | Topic names appear one after another, 0.04 of progress apart |
| 0.15-0.75 | The figure constructs itself |
| 0.75-0.85 | Figure complete; its labels and the button settle |
| 0.85-1.00 | Figure shrinks towards the ink line while the next chapter's grid appears beneath |

Figures:
- **O Level (4024): geometry to graph.** A compass arc swings, a triangle is constructed, its base becomes the x-axis, and a parabola draws through two marked roots.
- **Add Maths (4037): circle to wave.** A point travels round a unit circle while a dashed guide carries its height across and traces y = sin x for two periods. Scrolling moves the point.
- **A Level (9709): slope to area.** A tangent slides along a curve with its gradient shown to 2 d.p., then rectangles under the curve go 4, 8, 16, 32 and merge into the shaded area, with the true sum updating each time.
- **Further (9231): the plane opens.** The page turns to night, an Argand diagram appears, the roots of z^n = 1 spread for n = 3 to 8, and their dots scatter into a slowly rotating field of at most 600 points (250 on phones) that moves away from the pointer.

Labels for unopened levels say "Not yet open" from the start of the chapter.

### 6.4 Page and component transitions
| Action | Motion |
|---|---|
| Chapter row to chapter page | Title travels to its new position (shared element), 350ms |
| Bank to practice | Paper sheet grows from the clicked row, 350ms |
| Next question | Sheet leaves left 140ms, new one enters from right 220ms; reversed for Previous |
| Open hint / step | Panel grows from its button, text writes in left to right, 220ms |
| Mark awarded | Red tick draws in 180ms, score digit rolls 300ms |
| Set finished | Marks count up, ink line completes a circle, 900ms, skippable |
| Filter or sort | Items slide to new places (FLIP), 280ms |
| Theme change | Circular wipe from the toggle, 400ms |
| Hover / press on button | 2px lift 140ms / scale 0.97 90ms |

A new click interrupts any running transition. Keyboard navigation between questions must not queue animations. After a student's 10th question in a session, cut the question slide to 120ms.

### 6.5 Fallbacks
- `prefers-reduced-motion`: no sticky stages, no particles, no travel. Every figure shows finished, with 150ms fades only.
- Add a visible "Reduce motion" toggle beside sound.
- If a phone or laptop averages under 45fps in the first chapter, halve the particles and drop the pointer effects.
- Where View Transitions are unsupported, navigate instantly.

### 6.6 Sound
Off by default. Short recorded samples with a licence you have checked and recorded in `docs/`, under 30KB each, for hint, step, mark awarded and set finished. No sounds on navigation links or on scroll.

### 6.7 Seven things the site must have
| Requirement | Where and how |
|---|---|
| Section transitions | The ink line and the paper colour carry one level into the next. No hard cuts, no fades of whole sections |
| Page transitions | Shared element and sheet transitions from 6.4 |
| Parallax | Home journey only: grid moves at 0.85x, figure at 1x, faint notation at 1.1x, never more than 40px of offset. Off on phones |
| Scroll animations | The level chapters in 6.3 |
| Cursor interactions | Hero graph paper bends slightly towards the pointer (radius 140px, at most 6px), sheet tilt, dot field moves away. Keep the normal system cursor |
| Media showcase | The working question sheet, plus a marking demonstration built from live components, not a video or screenshot |
| Micro interactions | The table below |

### 6.8 Twenty transitions, each with a place
| Transition | Place | Specification |
|---|---|---|
| 3D tilt | Hero sheet | Max 3 degrees, desktop only |
| Number pop-in | Mark total in the margin | Scale 0.8 to 1.08 to 1, 260ms |
| Text state swaps | Waitlist and Save buttons ("Sending", "Added") | Old text up, new text up from below, 220ms, fixed width |
| Confetti burst | End of a set of 10 only | Small maths symbols from the score, under 60 pieces, 900ms |
| Gooey plus reveal | Filter button on the chapter page | Unseen and Retry split out from a plus, 320ms |
| Icon swap | Theme and sound toggles | Rotate and crossfade, 180ms |
| Success check | Waitlist success, correct marking | Stroke draws, 250ms |
| Avatar group hover | Skip | There are no user accounts; inventing faces is made-up proof |
| Card stack hover | Retry list | Mistaken questions fan out like sheets, 8px apart, 220ms |
| Error state shake | Invalid email | 3 shakes, 6px, 300ms, with a text message |
| Input clear with dissolve | Search clear button | Text fades and lifts 6px, 160ms, focus stays |
| Skeleton loader and reveal | Question sheet and search results | Only after 300ms of waiting, same size as content |
| Text reveal | Home headlines | Mask rise, once, 600ms |
| Shimmer text | "Loading solution" text | Only while loading |
| Organic shimmer | Skeleton shapes | Slow uneven highlight, 1.4s loop, only while loading |
| Dropdown menu morph | Level switcher in the header | Button grows into the menu, 220ms |
| Toast open/close | Undo after marking | Up 220ms, down 140ms, `aria-live` |
| Like button | "Save question", only if approved | Bookmark fills with one squash, 250ms |
| Learn more hover | "See all four levels" link | Underline draws left to right, 200ms |
| Checkbox check | Filters and done questions | Box fills, tick draws, 160ms |

Keyboard users get the same states on focus as on hover. 6.5 applies to all of these.

### 6.9 Outside sources: what to take
| Source | Use it for | Limits |
|---|---|---|
| 21st.dev | Starting code for the dropdown morph, checkbox and toast | Check each component's licence; free installs are limited |
| OriginKit | Study "Reactive Grid" for the hero graph paper | Needs a free key for code. No 3D, glitter or dithered pieces |
| Supahero | Compare layouts for the opening screen: headline beside a working product | Inspiration only, copy no design |
| MotionSites | Study timing and staging of animated heroes | Do not use scraped copies of its paid prompts |
| Kawaii text animations | Waiting on the owner's link | Until then use mask rise, odometer and marker highlight |

Treat all borrowed code as raw material: rewrite it in the project's plain CSS (add no Tailwind or shadcn), apply the tokens, strip extra dependencies, add keyboard and reduced-motion support, and obey the banned list. Record source and licence for each in `docs/credits.md`. If you cannot open a source, say so and build the effect yourself.

### 6.10 Build order
Build the opening screen and the Add Maths chapter first. Show the owner a screen recording at 1366x720 and 390x844 and wait for approval before building the other three.

## Acceptance criteria
- Every hint, step and mark is fully visible at 1366x600, 1366x720, 1440x900 and 390x844.
- Question body text is at least 15px at 390px width.
- No horizontal page scroll at 320px.
- Lighthouse mobile on `/` and a practice page: performance 90+, accessibility 100, best practices 95+. Layout shift under 0.05.
- Everything works by keyboard with visible focus. Touch targets at least 44px.
- No console errors. Both build modes and `npm run check` pass.
- Scroll scenes hold 55fps or better in a DevTools performance trace with 4x CPU slowdown; report the measured figure.
- Scrolling top to bottom and back leaves no half-drawn, overlapping or blank state. Resizing and rotating mid-scroll does too.
- Home page JavaScript stays under 200KB gzipped, and figure code loads after first paint.
- With JavaScript disabled, all four levels are readable.
- Remove `shots/` from the repository and add it to `.gitignore`.

- No item on the banned list appears on any screen. Each of the 20 transitions is either working or listed with the reason it was left out.

## Final report
Give before and after screenshots, the Lighthouse numbers you actually measured, every item you could not complete and why, and anything that still needs a real iPhone or Android phone to verify. Do not say something passes unless you ran the check.
