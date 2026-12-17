"""Word-token mark-scheme parser (v6) for Paper 2.

Built for the compiled P2 schemes, where each question is a pasted table in one
of a few layouts:

    answers | code | total | notes
    answers | code | notes           (no total column; codes are the marks)
    answers | total | code + notes   (codes live inside the comments column)
    answers | total | notes

Word tokens (render.words) keep x positions accurate even when the PDF glues
two cells into one span ('2 M1', 'M1 for ...').
"""
import re
import render

UNIT = r"(?:SC|[A-Z]{1,2})\d{1,2}(?:\s?(?:ft|FT|√))?"
CODE = re.compile(r"^" + UNIT + r"$")
CODE_COMBO = re.compile(
    r"^(?:" + UNIT + r")(?:[,/&+]" + UNIT + r")*$"
)
NUM = re.compile(r"^(?:\[(\d{1,2})\]|(\d{1,2}))(?:ft|FT|√)?$")
WORDY = re.compile(r"[A-Za-z]{2,}")
parse6_last = {}


def is_code(t):
    t = t.strip()
    return bool(CODE.match(t) or CODE_COMBO.match(t))


def code_value(t):
    vals = re.findall(r"(?:SC|[A-Z]{1,2})(\d{1,2})(?:\s?(?:ft|FT|√))?", t)
    return sum(int(v) for v in vals) if vals else 0


def num_info(t):
    t = t.strip()
    m = NUM.match(t)
    if not m:
        return None
    v = int(m.group(1) or m.group(2))
    if 1 <= v <= 20:
        return v, bool(m.group(1))
    return None


def is_num(t):
    return num_info(t) is not None


def num_value(t):
    n = num_info(t)
    return n[0] if n else 0


def _cluster(points, tol=13.0):
    """Single-linkage x clusters. points: list of (x, ...) sorted by x."""
    pts = sorted(points, key=lambda p: p[0])
    cls = []
    for p in pts:
        if cls and p[0] - cls[-1][-1][0] <= tol:
            cls[-1].append(p)
        else:
            cls.append([p])
    return cls


# ---------------------------------------------------------------------------
# labels
# ---------------------------------------------------------------------------

def split_label(items, block_n):
    """Return (label, atoms, rest) for one physical row of word tokens.

    items: list of span dicts sorted by x.  rest is a list of [span, text, x].
    """
    toks = []
    for s in sorted(items, key=lambda s: s["x"]):
        t = render.clean(s["t"]).strip()
        if t:
            toks.append([s, t])
    if not toks:
        return None, [], []
    # build a character stream over the left-hand tokens (number + part labels)
    chars = []  # (tok_idx, offset_in_tok, char)
    tok_ranges = []  # (first_char_index, end_char_index) for each token
    prev_bbox = None
    for idx, (s, t) in enumerate(toks[:8]):
        if idx > 0 and s["x"] > 185:
            break
        if idx == 0:
            sep = ""
        else:
            gap = 99.0
            bb = s.get("bbox")
            if bb and prev_bbox:
                gap = bb[0] - prev_bbox[2]
            # two-digit question numbers are often split into two spans
            if (
                idx == 1
                and toks[0][1].isdigit()
                and len(toks[0][1]) == 1
                and t[:1].isdigit()
                and toks[0][0]["x"] < 100
                and s["x"] - toks[0][0]["x"] <= 9.0
            ):
                sep = ""
            elif (
                toks[idx - 1][1].endswith("(")
                or t.startswith(")")
                or (toks[idx - 1][1].isdigit() and t.startswith("("))
                or (toks[idx - 1][1][-1:].isdigit() and t == "(")
            ):
                sep = ""
            else:
                sep = "" if gap <= 1.8 else " "
        for ch in sep:
            chars.append((None, None, ch))
        start_ci = len(chars)
        for off, ch in enumerate(t):
            chars.append((idx, off, ch))
        tok_ranges.append((start_ci, len(chars)))
        prev_bbox = s.get("bbox") or prev_bbox
    text = "".join(c[2] for c in chars)

    pos = 0
    x0 = toks[0][0]["x"]
    m = re.match(r"^(\d{1,2})(?!\d)", text)
    if m and x0 < 150:
        num = int(m.group(1))
        if num == block_n or (x0 < 95 and 1 <= num <= 120):
            pos = m.end()
    parts = []
    while True:
        q = pos
        while q < len(text) and text[q] == " ":
            q += 1
        mm = re.match(r"^\(([a-z]{1,2}|[ivx]{1,4})\)", text[q:])
        if not mm:
            break
        parts.append("(" + mm.group(1) + ")")
        pos = q + mm.end()
    if pos == 0:
        return None, [], [[s, t, s["x"]] for s, t in toks]
    label = "".join(parts) if parts else None
    rest = []
    for idx, (s, t) in enumerate(toks):
        if idx < len(tok_ranges):
            a, b = tok_ranges[idx]
            if a >= pos:
                rest.append([s, t, s["x"]])
            elif b > pos:
                off = pos - a
                rem = t[off:]
                if rem:
                    bb = s.get("bbox") or (s["x"], 0, s["x"] + len(t) * 5.0, 0)
                    width = max(bb[2] - bb[0], 1.0)
                    frac = off / max(len(t), 1)
                    ns = dict(s)
                    ns["x"] = s["x"] + width * frac
                    ns["bbox"] = (bb[0] + width * frac, bb[1], bb[2], bb[3])
                    rest.append([ns, rem, ns["x"]])
        else:
            rest.append([s, t, s["x"]])
    return label, parts, rest


# ---------------------------------------------------------------------------
# parser
# ---------------------------------------------------------------------------

def parse_block6(block, doc=None, qmarks=None):
    raw = []
    for pi, r in block.get("rows", []):
        items = []
        for s in sorted(r["items"], key=lambda s: s["x"]):
            t = render.clean(s["t"]).strip()
            if t:
                items.append(s)
        if items:
            raw.append((pi, r["y"], items))
    raw.sort(key=lambda v: (v[0], v[1]))
    merged = []
    for pi, y, items in raw:
        if merged and merged[-1][0] == pi and abs(merged[-1][1] - y) <= 5.0:
            merged[-1][2].extend(items)
            merged[-1][2].sort(key=lambda s: s["x"])
        else:
            merged.append([pi, y, list(items)])

    # ---- rows with labels
    rows = []
    for pi, y, items in merged:
        label, atoms, rest = split_label(items, block.get("n"))
        rows.append(
            {
                "pi": pi,
                "y": y,
                "label": label,
                "atoms": atoms,
                "items": rest,  # [s, t, x]
            }
        )

    # ---- attach label-only rows to the nearest content row
    def has_content(row):
        return any(t for _, t, _ in row["items"])

    for i, row in enumerate(rows):
        if not row["label"] or has_content(row):
            continue
        tgt = None
        for j in range(i - 1, -1, -1):
            if rows[j]["pi"] != row["pi"]:
                break
            if has_content(rows[j]):
                if row["y"] - rows[j]["y"] <= 13:
                    tgt = j
                break
        if tgt is None:
            for j in range(i + 1, len(rows)):
                if rows[j]["pi"] != row["pi"]:
                    break
                if has_content(rows[j]):
                    if rows[j]["y"] - row["y"] <= 13:
                        tgt = j
                    break
        if tgt is not None and rows[tgt]["label"] is None:
            rows[tgt]["label"] = row["label"]
            rows[tgt]["atoms"] = row["atoms"]
        row["drop"] = True
    rows = [r for r in rows if not r.get("drop")]

    # ---- infer code column
    code_pts = []
    for ri, row in enumerate(rows):
        for s, t, x in row["items"]:
            if is_code(t) and x >= 175:
                code_pts.append((x, ri, t))
    code_x = None
    if code_pts:
        best = None
        for c in _cluster(code_pts, 14.0):
            rws = set(p[1] for p in c)
            xs = sorted(p[0] for p in c)
            med = xs[len(xs) // 2]
            score = (len(rws), len(c), -med)
            if best is None or score > best[0]:
                best = (score, med)
        code_x = best[1]

    # ---- infer numeric total column
    num_pts = []
    for ri, row in enumerate(rows):
        for s, t, x in row["items"]:
            ni = num_info(t)
            if ni is None or x < 215:
                continue
            num_pts.append((x, ri, ni[0], ni[1]))
    total_x = None
    if num_pts:
        cls = []
        for c in _cluster(num_pts, 13.0):
            rws = set(p[1] for p in c)
            xs = sorted(p[0] for p in c)
            med = xs[len(xs) // 2]
            brack = sum(1 for p in c if p[3])
            cls.append((len(rws), len(c), brack, med, c))
        cands = []
        if code_x is not None:
            for c in cls:
                dist = abs(c[3] - code_x)
                if dist <= 58 and (c[0] >= 2 or c[2] >= 1 or c[1] >= 1):
                    cands.append((c, dist))
            if cands:
                # most rows, then closest to code column, then brackets
                c, dist = max(cands, key=lambda v: (v[0][0], -v[1], v[0][2]))
                total_x = c[3]
        else:
            multi = [c for c in cls if c[0] >= 2]
            pool = multi if multi else [c for c in cls if c[2] >= 1]
            if pool:
                c = max(pool, key=lambda c: (c[0], c[1], c[2], c[3]))
                total_x = c[3]

    parse6_last.clear()
    parse6_last.update(note_x=None, code_x=code_x, total_x=total_x, totals=[], mode="")

    # ---- classify tokens on each physical row
    for row in rows:
        ans, notes = [], []
        total_val = 0
        codes = 0
        for s, t, x in row["items"]:
            # total column
            if total_x is not None and is_num(t) and abs(x - total_x) <= 14:
                total_val += num_value(t)
                continue
            if total_x is not None:
                if abs(x - total_x) <= 14 and not is_code(t):
                    # stray mark decoration in the totals column (e.g. ft)
                    continue
                if code_x is not None and total_x > code_x:
                    # layout: answers | code | total | notes
                    if x < code_x - 9:
                        ans.append(t)
                    elif is_code(t):
                        continue
                    elif x > total_x + 10:
                        notes.append(t)
                    else:
                        # between the code and total columns: ignore short
                        # mark decorations, keep real notes
                        if t in ("√", "✓", "ft", "FT") or len(t) <= 1:
                            continue
                        notes.append(t)
                else:
                    # totals sit left of the codes (or there is no code column):
                    # answers | total | comments (codes + prose)
                    if x < (total_x - 9):
                        ans.append(t)
                        continue
                    if is_code(t):
                        continue
                    if x > total_x + 5:
                        if t in ("√", "✓"):
                            continue
                        notes.append(t)
                    else:
                        if t in ("√", "✓", "ft", "FT"):
                            continue
                        ans.append(t)
                continue
            # ---- no total column: marks come from the code tokens
            if code_x is None:
                if is_code(t):
                    codes += code_value(t)
                    continue
                ans.append(t)
                continue
            if is_code(t):
                codes += code_value(t)
                continue
            if x < code_x - 6:
                ans.append(t)
            else:
                notes.append(t)
        row["answer"] = re.sub(r"\s{2,}", " ", " ".join(ans)).strip()
        row["notes"] = re.sub(r"\s{2,}", " ", " ".join(notes)).strip()
        row["total"] = total_val or None
        row["codes"] = codes

    # ---- build logical rows keyed by labelled rows
    logical = []
    for row in rows:
        has = bool(row["answer"] or row["notes"] or row["total"] or row["codes"])
        if not has and row["label"] is None:
            continue
        if row["label"] is not None:
            logical.append(
                {
                    "pi": row["pi"],
                    "y": row["y"],
                    "label": row["label"],
                    "atoms": row["atoms"],
                    "answer": row["answer"],
                    "notes": row["notes"],
                    "codes": row["codes"],
                    "total": row["total"],
                    "rows": [row],
                }
            )
        elif logical:
            prev = logical[-1]
            if row["answer"]:
                prev["answer"] = (prev["answer"] + " " + row["answer"]).strip()
            if row["notes"]:
                prev["notes"] = (prev["notes"] + " " + row["notes"]).strip()
            prev["codes"] += row["codes"]
            if row["total"]:
                prev.setdefault("extra_total", 0)
                prev["extra_total"] = (prev.get("extra_total") or 0) + row["total"]
            prev["rows"].append(row)
        elif row["answer"] or row["notes"] or row["codes"]:
            logical.append(
                {
                    "pi": row["pi"],
                    "y": row["y"],
                    "label": None,
                    "atoms": [],
                    "answer": row["answer"],
                    "notes": row["notes"],
                    "codes": row["codes"],
                    "total": row["total"],
                    "rows": [row],
                }
            )
        # total-only rows are collected below

    totals = []
    for row in rows:
        if row["total"]:
            totals.append((row["pi"], row["y"], row["total"]))
    totals.sort()
    code_total = sum(lr["codes"] for lr in logical)
    total_sum = sum(t[2] for t in totals)

    use_totals = total_x is not None and totals and logical
    mode = "codes"
    if use_totals:
        # guard against a lone grand total printed under a codes-only table
        if qmarks and total_sum > qmarks and code_total == qmarks and code_total < total_sum:
            use_totals = False
            mode = "codes(grand-total-ignored)"
    if use_totals:
        mode = "totals"
        n = len(logical)
        k = len(totals)
        assigned = [None] * n
        if k == n:
            mode = "totals:seq"
            for i, lr in enumerate(logical):
                assigned[i] = totals[i][2]
        else:
            # top-aligned totals sit at / just above the first row of their cell
            match = []
            ri = 0
            ok = True
            for j, (tp, ty, tv) in enumerate(totals):
                while ri < n and (logical[ri]["pi"], logical[ri]["y"]) < (tp, ty - 4):
                    ri += 1
                if (
                    ri < n
                    and logical[ri]["pi"] == tp
                    and ty - 4 <= logical[ri]["y"] <= ty + 18
                ):
                    match.append(ri)
                    ri += 1
                else:
                    ok = False
                    break
            if ok:
                mode = "totals:top"
                for (tp, ty, tv), i in zip(totals, match):
                    assigned[i] = (assigned[i] or 0) + tv
            else:
                mode = "totals:batch"
                # a total closes the rows since the previous total; a total
                # strictly above the next row belongs to the previous batch,
                # one on the row's baseline belongs to the row it sits on
                batch = []
                ti = 0
                for i, lr in enumerate(logical):
                    key = (lr["pi"], lr["y"])
                    while ti < k and (totals[ti][0], totals[ti][1]) < (key[0], key[1] - 3):
                        if batch:
                            assigned[batch[0]] = (assigned[batch[0]] or 0) + totals[ti][2]
                        else:
                            assigned[i] = (assigned[i] or 0) + totals[ti][2]
                        batch = []
                        ti += 1
                    batch.append(i)
                    while ti < k and (totals[ti][0], totals[ti][1]) <= (key[0], key[1] + 4):
                        assigned[batch[0]] = (assigned[batch[0]] or 0) + totals[ti][2]
                        batch = []
                        ti += 1
                if ti < k and batch:
                    assigned[batch[0]] = (assigned[batch[0]] or 0) + totals[ti][2]
        for i, lr in enumerate(logical):
            lr["marks"] = assigned[i]
    if not use_totals:
        for lr in logical:
            lr["marks"] = lr["codes"] or None

    parse6_last.update(totals=[(round(y, 1), v) for _, y, v in totals], mode=mode,
                       code_total=code_total, total_sum=total_sum)

    out = []
    for lr in logical:
        ans = re.sub(r"\s{2,}", " ", lr["answer"]).strip()
        notes = re.sub(r"\s{2,}", " ", lr["notes"]).strip()
        marks = lr["marks"]
        if not ans and not notes and not marks:
            continue
        out.append(
            {
                "part": lr["label"],
                "answer": ans,
                "notes": notes,
                "marks": marks,
            }
        )
    return out
