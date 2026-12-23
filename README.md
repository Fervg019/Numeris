# numeris — O Level Mathematics 4024

A topical exam workbook for Cambridge O Level Mathematics 4024. Every question in
the 2026 worksheet archive is printed as a vector exam sheet (the PDF's own glyphs
and figures, not a scan), split by paper and grouped into 22 broad topics.
Practice has hints, step-by-step answers and self-marking. The chapter answer key
opens once 5 questions in the chapter are marked done.

## Run

```bash
npm install
npm run dev -- --port 3123
```

Open <http://127.0.0.1:3123/> (use `127.0.0.1`, not `localhost`, on Windows).

Production:

```bash
npm run build
npm start -- --port 3123
```

Node 20.9+ is required by Next 16; this checkout has been built and run on Node 26.

## What is in the bank

| | Chapters | Questions | Marks | Questions with a scheme |
| --- | ---: | ---: | ---: | ---: |
| Paper 1 | 12 | 986 | 3,016 | 986 |
| Paper 2 | 10 | 516 | 4,075 | 516 |

- Chapters are grouped into broad topics with plain titles (`Number`, `Algebra`,
  `Geometry`, `Statistics` and so on). Related worksheet topics live in one
  chapter; no source folder or subgroup name is shown in the interface.
- Paper 1 questions are vector cuts from the question booklet, one or more SVG
  sheets per question.
- Paper 2 questions are whole past-paper questions compiled into topic booklets.
  Schemes that exist only as printed tables, matrices or formulae are kept as
  cropped images of the printed block rather than guessed at.
- Slugs are the broad topic names (`number`, `algebra`, `p2-statistics`).
- Paper 1 keys are exact crops of the printed mark-scheme block (one image per
  page the block spans), so fractions, powers and symbols stay as printed.
- Paper 2 keys are the archive's mark scheme rows: part label, printed answer,
  marks, notes, and an image when the row needs the printed layout.  Any
  question whose parsed rows do not add up to the printed sheet marks is shown
  as an exact crop of the printed block instead.

## Routes

| Route | What it shows |
| --- | --- |
| `/` | Home page, how-it-works |
| `/bank` | Chapter ledger (Paper 1) |
| `/bank?paper=2` | Chapter ledger (Paper 2) |
| `/search` | Search across all questions |
| `/chapter/[slug]` | Question list, progress, answer-key state |
| `/chapter/[slug]/answers` | Full key once unlocked |
| `/q/[id]` | Practice page: question sheet, hint, step-by-step answer, self-marking, question map |
| `/practice/[slug]/[n]` | Old question link; sends the reader to `/q/[id]` |

Both papers share one progress store. Unknown slugs, ids and question numbers
return 404.

## Answers and progress

On the practice page `/q/[id]`, any question's hint and answer can be opened
without a gate. The answer loads from a small per-question file,
`/answers/q/<id>.json`, only when the student presses Hint or Show answer, and
the printed scheme images live in `/answers/img/` as separate files. The answer
is not in the page HTML. The student then marks the question Got it, Partly or
Missed.

The full chapter answer key at `/chapter/[slug]/answers` uses the rule in
`lib/progress.ts`:

```ts
unlockAt(total) = max(1, min(5, total))
```

It opens when that many questions in the chapter are marked done (a chapter with
fewer than five opens at its own total). Its data is `/answers/<slug>.json`.

Practice progress (self-marks, retries, last question) is `localStorage` key
`numeris.olevel.v2`; the bank's marked-done list is `numeris.olevel.v1`. The
footer has a reset control that clears both.

## Structure

```
app/
  layout.tsx              fonts, metadata
  page.tsx                home page
  bank/page.tsx           chapter ledger (?paper=2)
  search/page.tsx         search page
  chapter/[slug]/         chapter + answer-key routes
  q/[id]/                 practice page (one question by stable id)
  practice/[slug]/[n]/    old question link -> /q/[id]
  mistakes/, mocks/       placeholder pages
  globals.css             the whole design system
  practice.css            practice page and question map additions
  nx.css                  styles for the placeholder pages
  icon.svg                favicon
components/
  Chrome.tsx              header, footer (reset)
  HomeIntro.tsx           home hero, paper cards, method, features
  BankView.tsx            paper tabs (real links) and chapter ledger
  ChapterView.tsx         question list and answer-key state
  AnswersView.tsx         chapter answer key once unlocked
  SearchView.tsx          search box and results
  Practice.tsx            old practice page (no longer routed; kept for reference)
  practice/Practice.tsx   sheet, zoom, hint, steps, self-mark, map, strip
  practice/Scheme.tsx     mark scheme rows (shared with the answer key)
  practice/pieces.tsx     tick, self-mark buttons, dialogs
  nx/                     placeholder page chrome
lib/
  bank.ts                 JSON loader, chapter/question lookup, totals
  progress.ts             localStorage marked-done store
  practice-key.ts         answer steps and hint from a key file
  practice-progress.ts    localStorage self-mark store (v2)
  key.ts                  chapter key file types
data/
  bank/                   Paper 1 JSON (12 chapters)
  bank-p2/                Paper 2 JSON (10 chapters)
  meta/                   stable question ids (ids.json, questions.json)
public/
  answers/<slug>.json     Chapter keys, loaded when the key is unlocked
  answers/q/<id>.json     Per-question answer for the practice page
  answers/img/            Printed mark-scheme images
  search-index.json       Search list (question text, chapter name and blurb, number, marks)
scripts/                  PDF compilers, exports and content check (see scripts/README.md)
```

`data/` is read on the server per request in development and cached in production.
Pages are statically generated for every chapter and question, so the built site
does not need the source PDFs.

## Data shape

```ts
type Chapter = {
  slug: string; title: string; blurb: string;
  paper: 1 | 2;
  questions: Question[];
};

type Question = {
  n: string;            // printed question number
  marks: number;
  svg: string[];        // one or more question sheets
  text: string;         // extracted text, used for hints and metadata
  answers: SchemeRow[];
};

type SchemeRow = {
  part: string | null;  // "(a)(ii)"
  answer: string;
  marks: number | null;
  notes: string;
  image?: string;       // data:image/png;base64,... when the row is printed
};
```

Every chapter file carries its own `blurb`. Neither file has a difficulty label.
A Paper 1 key row carries only an `image`; Paper 2 rows use the text fields.

## Rebuilding the bank

The compilers live in `scripts/` and need PyMuPDF. They are not part of the app
runtime.

```bash
python -m pip install -r scripts/requirements.txt
python scripts/render.py       # Paper 1 raw topics -> data/raw-bank
python scripts/render2.py      # Paper 2 raw topics -> data/raw-bank-p2
python scripts/regroup_bank.py # raw topics -> grouped data/bank and data/bank-p2
python scripts/export_answers.py  # grouped bank -> public/answers
python scripts/build_meta.py      # stable ids -> data/meta
python scripts/export_practice_answers.py  # per-question answers + scheme images
python scripts/build_search_index.py       # search list -> public/search-index.json
python scripts/audit_p1.py     # read-only report, raw Paper 1
python scripts/audit_p2.py     # read-only report, raw Paper 2
```

The raw compilers never write into `data/bank` or `data/bank-p2`, so a rebuild
cannot bring back old topic chapters. `scripts/regroup_bank.py` reads the raw
folders and writes the 22 broad chapters, keeping the existing explanations in
the new question order. Extra topic files in `data/extra-bank/` and
`data/extra-bank-p2/` hold added questions and their explanations. The script
appends them to their groups, so a raw rebuild keeps them too. Details,
including the archive's known under-printed schemes, are in `scripts/README.md`.

## Themes

The stylesheet still holds four identities: O Level (paper, ink, green),
Additional Mathematics (indigo and brass), A Level (graphite and copper) and
Further Mathematics (night and acid). Only the 4024 bank is in this build, so the
level switch is hidden until the other banks exist. The page always uses the
O Level theme.

## Static deploy

`NUMERIS_STATIC_EXPORT=1 npx next build` writes a fully static `out/` folder. The
worker in `freebuff-static/worker.js` serves it and adds `.html` for page routes.
The preview site is deployed from `freebuff-static/manifest.json`.

## Private use

The question sheets and mark schemes are Cambridge material and are kept for
personal study only. Do not publish this site or the data. Get permission from
Cambridge before any public launch.

## Checks

```bash
npm run lint
npx tsc --noEmit
npm run check     # content check: data, ids, answer files, images, search list
npm run build
```
