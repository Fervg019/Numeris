# numeris — O Level Mathematics 4024

A topical exam workbook for Cambridge O Level Mathematics 4024. Every question in
the 2026 worksheet archive is printed as a vector exam sheet (the PDF's own glyphs
and figures, not a scan), split by paper and grouped into broad topics.
The official mark scheme stays locked until the chapter has earned it.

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
| `/` | Paper 1 ledger, totals, how-it-works |
| `/?paper=2` | Paper 2 ledger |
| `/chapter/[slug]` | Question list, progress, answer-key state |
| `/chapter/[slug]/answers` | Full key once unlocked |
| `/practice/[slug]/[n]` | One question sheet and its scheme gate |

Both papers share one progress store. Unknown slugs and question numbers return
404.

## The lock

`lib/progress.ts` holds the rule:

```ts
unlockAt(total) = max(1, min(5, total))
```

A chapter's key opens when that many questions are marked done (a chapter with
fewer than five opens at its own total). Once the key is open, individual answers
can be revealed on the practice page, and the whole chapter is readable at
`/chapter/[slug]/answers`. Progress is `localStorage` key `numeris.olevel.v1`; the
footer has a reset control.

The answers are not in the page HTML. Each chapter's key is a static file at
`/answers/<slug>.json`, and the browser loads it only when the key is open and the
student clicks reveal.

## Structure

```
app/
  layout.tsx              fonts, metadata
  page.tsx                intro home page
  bank/page.tsx           question bank ledger (?paper=2 in the browser)
  chapter/[slug]/         chapter + answers routes
  practice/[slug]/[n]/    single-question route
  globals.css             the whole design system
  icon.svg                favicon
components/
  Chrome.tsx              header, footer (reset)
  HomeIntro.tsx           intro hero, paper cards, method, features
  BankView.tsx            paper tabs (real links) and chapter ledger
  ChapterView.tsx         question list and answer-key state
  AnswersView.tsx         unlocked key (fetched from /answers)
  Practice.tsx            sheet, zoom, lock/reveal, mark-done, prev/next
lib/
  bank.ts                 JSON loader, chapter/question lookup, totals
  progress.ts             localStorage progress store (useSyncExternalStore)
data/
  bank/                   Paper 1 JSON (12 files)
  bank-p2/                Paper 2 JSON (10 files)
public/
  answers/                Mark schemes per chapter, loaded on reveal
scripts/                  PDF -> raw JSON compilers + grouping (see scripts/README.md)
freebuff-static/          Static export output + Cloudflare worker (worker.js)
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

## Checks

```bash
npm run lint
npx tsc --noEmit
npm run build
```
