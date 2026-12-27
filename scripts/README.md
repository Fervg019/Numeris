# Bank compilers

These scripts turn the worksheet PDFs into the JSON files under `data/`. The site
only reads the grouped JSON; nothing here runs at request time.

```
scripts/
  render.py      Paper 1 compiler + shared vector renderer -> data/raw-bank/
  render2.py     Paper 2 compiler -> data/raw-bank-p2/
  regroup_bank.py  raw and extra topics -> grouped data/bank/ and data/bank-p2/
  parse7.py      Paper 2 column-aware scheme row parser (uses parse6.split_label)
  parse6.py      word-token scheme parser (label splitting)
  export_answers.py  writes public/answers/<slug>.json from the grouped banks
  build_meta.py  assigns stable question ids -> data/meta/questions.json (hash to id)
                 and data/meta/ids.json (chapter slug to ordered ids)
  export_practice_answers.py  writes one answer file per question -> public/answers/q/<id>.json
                 and the printed scheme images -> public/answers/img/
  build_search_index.py  writes the search list -> public/search-index.json
  build_meta_files.py  writes public/robots.txt and public/sitemap.xml from lib/site.ts
                       (private mode blocks crawlers and keeps the sitemap empty)
  check_content.py  read-only content check (data, ids, answer files, images, search list)

## Authored text chapters

Chapters that have been rewritten as original content live in `data/original/`.
Each question is plain text with KaTeX maths in `$...$` (inline) or `$$...$$`
(display), an optional separate figure with alt text, its own hint, worked steps
and one answer per part. `build_original.py` checks the source and compiles it
over the matching chapter in `data/bank/` or `data/bank-p2/`. The legacy sheet
questions in other chapters are untouched.

```
python scripts/build_original.py      # data/original/*.json -> data/bank/<slug>.json
node scripts/check_math.mjs           # every maths snippet must parse with KaTeX
python scripts/build_meta.py
python scripts/export_answers.py
python scripts/export_practice_answers.py
python scripts/build_search_index.py
python scripts/build_meta_files.py
python scripts/check_content.py
```
  audit_p1.py    read-only sanity report over data/raw-bank/
  audit_p2.py    read-only sanity report over data/raw-bank-p2/
```

They need PyMuPDF:

```
python -m pip install -r scripts/requirements.txt
```

## Rebuild

From the repository root:

```
python scripts/render.py            # every raw Paper 1 chapter
python scripts/render2.py           # every raw Paper 2 chapter
python scripts/regroup_bank.py      # raw topics -> 22 grouped chapters
python scripts/export_answers.py    # rewrite public/answers/ after a rebuild
python scripts/build_meta.py        # refresh ids after regroup_bank.py (new questions get new ids)
python scripts/export_practice_answers.py  # rewrite public/answers/q/ and public/answers/img/
python scripts/build_search_index.py       # rewrite public/search-index.json
python scripts/check_content.py            # read-only content check
python scripts/render.py arithmetic
python scripts/render2.py p2-a60-probability-without-tree-diagram
python scripts/audit_p1.py          # no writes; per-chapter counts, raw Paper 1
python scripts/audit_p2.py          # no writes; prints per-chapter counts, raw Paper 2
```

The raw compilers write to `data/raw-bank` and `data/raw-bank-p2` (ignored by git).
They never write the site folders `data/bank` or `data/bank-p2`. Supplemental
topics live in `data/extra-bank/` (Paper 1) and `data/extra-bank-p2/`
(Paper 2). Their names start with `extra-`, and each file carries its questions
and explanations. Run `regroup_bank.py` after the raw compilers; it overwrites
the grouped folders, appends extra topics to their groups, renumbers each
chapter, checks the raw questions against the current grouped bank, and matches
the existing explanations in `data/explanations/`. It copies extra explanations
after the existing ones in each group.

`render2.py` also accepts `probe` to report scheme blocks without writing JSON:

```
python scripts/render2.py probe
```

## Paths

Defaults point at this machine's archive and this checkout:

| Variable | Default |
| --- | --- |
| `NUMERIS_P1_SOURCE` | `C:\Users\DELL\Desktop\Olevel\Olevel Math\Topicals\WORKSHEETS-20260619T144833Z-3-001\WORKSHEETS\O level P1` |
| `NUMERIS_P2_SOURCE` | `...\WORKSHEETS\O level P2\Final Topicals` |
| `NUMERIS_P1_OUT` | `data/raw-bank` next to these scripts |
| `NUMERIS_P2_OUT` | `data/raw-bank-p2` next to these scripts |
| `NUMERIS_P1_RAW` | `data/raw-bank` (read by `regroup_bank.py`) |
| `NUMERIS_P2_RAW` | `data/raw-bank-p2` (read by `regroup_bank.py`) |

Override any of them with an environment variable, for example:

```
$env:NUMERIS_P1_SOURCE = "D:\archive\O level P1"
python scripts/render.py
```

## What the Paper 2 compiler handles

- Question numbers recovered from the left margin as the longest `1,2,3,...` chain,
  not by font, so axis labels and matrix entries are ignored.
- Scheme blocks assembled per printed question, including picture blocks, page
  continuations and blocks that run over a page break.
- Rows parsed by columns with printed totals as the authority; code-only tables
  fall back to `M1`/`A1`/`B1` codes, notes kept with the row they annotate.
- Formulae that only exist as private-use glyphs (Cambria Math) are not
  transcribed: the whole printed block is cropped instead.
- A handful of archive anomalies are pinned in `FORCE`, `MS_SKIP`, `MS_BY_PRINTED`
  and `BLOCK_CROP` at the top of `render2.py`, each with a comment.

Paper 1 mark schemes are MathType tables, so `render.py` keeps each question's
printed scheme block as a grayscale image crop instead of transcribing it. The
`text` field on Paper 1 questions is still the old extracted wording; the chapter
list does not show it, and the search list uses it only for matching.

`audit_p1.py` is expected to report 0 problems: every question has a sheet and at
least one scheme crop, marks above zero, and no duplicate sheets. Run it on the
raw output before regrouping.

`audit_p2.py` is expected to report 0 `no-scheme`, 0 `fragment` and 0
`mark-mismatch` rows. When parsed Paper 2 rows do not add up to the sheet marks,
`render2.py` now shows the exact printed block instead. Some of those blocks
are themselves incomplete in the archive (for example A21 Q17 prints only part
(a)); the crop shows exactly what the archive has.
