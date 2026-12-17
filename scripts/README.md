# Bank compilers

These scripts turn the worksheet PDFs into the JSON files under `data/`. The site
only reads the JSON; nothing here runs at request time.

```
scripts/
  render.py      Paper 1 compiler + shared vector renderer -> data/bank/
  render2.py     Paper 2 compiler -> data/bank-p2/
  parse7.py      Paper 2 column-aware scheme row parser (uses parse6.split_label)
  parse6.py      word-token scheme parser (label splitting)
  audit_p2.py    read-only sanity report over data/bank-p2/
```

They need PyMuPDF:

```
python -m pip install -r scripts/requirements.txt
```

## Rebuild

From the repository root:

```
python scripts/render.py            # every Paper 1 chapter
python scripts/render2.py           # every Paper 2 chapter
python scripts/render.py arithmatics
python scripts/render2.py p2-a60-probability-without-tree-diagram
python scripts/audit_p2.py          # no writes; prints per-chapter counts
```

`render2.py` also accepts `probe` to report scheme blocks without writing JSON:

```
python scripts/render2.py probe
```

## Paths

Defaults point at this machine's archive and this checkout:

| Variable | Default |
| --- | --- |
| `AXIOM_P1_SOURCE` | `C:\Users\DELL\Desktop\Olevel\Olevel Math\Topicals\WORKSHEETS-20260619T144833Z-3-001\WORKSHEETS\O level P1` |
| `AXIOM_P2_SOURCE` | `...\WORKSHEETS\O level P2\Final Topicals` |
| `AXIOM_P1_OUT` | `data/bank` next to these scripts |
| `AXIOM_P2_OUT` | `data/bank-p2` next to these scripts |

Override any of them with an environment variable, for example:

```
$env:AXIOM_P1_SOURCE = "D:\archive\O level P1"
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

`audit_p2.py` is expected to report 0 `no-scheme` and 0 `fragment` rows. The ~28
mark mismatches it prints are archive under-prints (the compiled schemes omit or
misnumber printed totals); they are documented in the build notes, not parser
failures.
