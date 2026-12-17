# axiom — O Level Mathematics 4024

A topical exam workbook for Cambridge O Level Mathematics 4024. Every question in
the 2026 worksheet archive is printed as a vector exam sheet (the PDF's own glyphs
and figures, not a scan), split by paper and by the archive's own topic folders.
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
| Paper 1 | 34 | 1,059 | 3,376 | 1,059 |
| Paper 2 | 51 | 575 | 4,513 | 575 |

- Chapters are named after the source topic folders; the folder name is shown on
  the chapter header (`Source · A55 Quadratic Equation Solving And Algebra`).
- Paper 1 questions are vector cuts from the question booklet, one or more SVG
  sheets per question.
- Paper 2 questions are whole past-paper questions compiled into topic booklets.
  Schemes that exist only as printed tables, matrices or formulae are kept as
  cropped images of the printed block rather than guessed at.
- Answers are the archive's mark scheme rows: part label, printed answer, marks,
  notes, and an image when the row needs the printed layout.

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
`/chapter/[slug]/answers`. Progress is `localStorage` key `axiom.olevel.v1`; the
footer has a reset control.

## Structure

```
app/
  layout.tsx              fonts, metadata, theme boot script
  page.tsx                home (paper taken from ?paper=2)
  chapter/[slug]/         chapter + answers routes
  practice/[slug]/[n]/    single-question route
  globals.css             the whole design system
  icon.svg                favicon
components/
  Chrome.tsx              header (level switch), footer (reset)
  HomeView.tsx            paper switch, ledger, method, level cards
  ChapterView.tsx         question list and answer-key state
  AnswersView.tsx         unlocked key with image rows
  Practice.tsx            sheet, lock/reveal, mark-done, prev/next
lib/
  bank.ts                 JSON loader, chapter/question lookup, totals
  progress.ts             localStorage progress store (useSyncExternalStore)
  theme.ts                level switch store (useSyncExternalStore)
data/
  bank/                   Paper 1 JSON (34 files)
  bank-p2/                Paper 2 JSON (51 files)
scripts/                  PDF -> JSON compilers (see scripts/README.md)
```

`data/` is read on the server per request in development and cached in production.
Pages are statically generated for every chapter and question, so the built site
does not need the source PDFs.

## Data shape

```ts
type Chapter = {
  slug: string; folder: string; title: string; blurb: string;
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

The P2 files also carry `blurb`; the P1 loader supplies blurbs from `lib/bank.ts`.
Neither file has a difficulty label.

## Rebuilding the bank

The compilers live in `scripts/` and need PyMuPDF. They are not part of the app
runtime.

```bash
python -m pip install -r scripts/requirements.txt
python scripts/render.py       # Paper 1 -> data/bank
python scripts/render2.py      # Paper 2 -> data/bank-p2
python scripts/audit_p2.py     # read-only report
```

Source and output paths are overridable with `AXIOM_P1_SOURCE`, `AXIOM_P2_SOURCE`,
`AXIOM_P1_OUT` and `AXIOM_P2_OUT`. Details, including the archive's known
under-printed schemes, are in `scripts/README.md`.

## Themes

The header switches `<html data-theme>` between four identities: O Level (paper,
ink, green), Additional Mathematics (indigo and brass), A Level (graphite and
copper) and Further Mathematics (night and acid). Only the 4024 bank is in this
build; the other three show a "Theme preview" banner.

## Checks

```bash
npm run lint
npx tsc --noEmit
npm run build
```
