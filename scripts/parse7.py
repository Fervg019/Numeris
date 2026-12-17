"""Column-aware mark-scheme row parser (v7) for Paper 2.

Word tokens (render.words) keep x positions accurate even when the PDF glues
two cells into one span ('2 M1') or splits a label across spans ('58(' 'a)').

Table conventions:
    Answer | code column | numeric/row totals | notes
    Answer | numeric totals | codes + notes      (total column left of codes)
    Answer | codes ... with a lone [N] grand total | notes
    Answer | numeric totals only | notes

Rules:
  * When a numeric total column exists, marks come only from the printed
    totals.  Codes are ignored for marking.  A printed total covers the rows
    since the previous total (its table cell) and is attached to the first
    labelled row of that cell.
  * When no total column exists, marks come from summing mark codes (standalone
    or glued to the end of an answer span).
"""
import os
import re
import render
from parse6 import split_label

UNIT = r"(?:SC|[A-Z]{1,2})\d{1,2}(?:\s?(?:ft|FT|√))?"
CODE = re.compile(r"^" + UNIT + r"$")
CODE_COMBO = re.compile(
    r"^(?:" + UNIT + r")(?:\s*(?:\+|/|,|&)\s*(?:" + UNIT + r"))*$"
)
NUM_BARE = re.compile(r"^(\d{1,2})(?:\s?(?:ft|FT|√))?$")
NUM_BRACKET = re.compile(r"^\[(\d{1,2})\](?:\s?(?:ft|FT))?$")
EMBED_TOTAL = re.compile(r"^(.*?)\s*\[(\d{1,2})\](?:ft|FT)?$")
TRAIL_CODE = re.compile(r"^(.*\S)\s+(" + UNIT + r")$")
WORDY = re.compile(r"[A-Za-z]{2,}")
parse7_last = {}
DEBUG = False

DECOR = {"√", "✓", "ft", "FT", "cao", "oe", "isw", "soi", "awrt", "dep", "indep"}


def is_code(t):
    return bool(CODE.match(t) or CODE_COMBO.match(t))


def code_value(t):
    vals = re.findall(r"(?:SC|[A-Z]{1,2})(\d{1,2})(?:\s?(?:ft|FT|√))?", t)
    return sum(int(v) for v in vals) if vals else 0


def num_info(t):
    m = NUM_BARE.match(t)
    if m:
        v = int(m.group(1))
        if 1 <= v <= 20:
            return v, False
    m = NUM_BRACKET.match(t)
    if m:
        v = int(m.group(1))
        if 1 <= v <= 20:
            return v, True
    return None


def is_num(t):
    return num_info(t) is not None


def num_value(t):
    n = num_info(t)
    return n[0] if n else 0


def cluster_x(points, tol=10, maxw=24):
    pts = sorted(points, key=lambda p: p[0])
    cls = []
    for p in pts:
        if cls and p[0] - cls[-1][-1][0] <= tol and p[0] - cls[-1][0][0] <= maxw:
            cls[-1].append(p)
        else:
            cls.append([p])
    return cls


def _embedded_x(s, full, prefix):
    bbox = s.get("bbox") or (s["x"], 0, s["x"] + len(full) * 5, 0)
    width = max(bbox[2] - bbox[0], 1.0)
    frac = (len(prefix) + 1.0) / max(len(full), 1)
    return bbox[0] + width * frac


def parse_block7(block, doc=None, qmarks=None):
    # ------------------------------------------------------------------
    # 1. physical rows (merge baseline jitter within 5pt)
    # ------------------------------------------------------------------
    src = []
    for pi, r in block.get("rows", []):
        items = []
        for s in sorted(r["items"], key=lambda s: s["x"]):
            t = render.clean(s["t"]).strip()
            if t:
                items.append(s)
        if items:
            src.append((pi, r["y"], items))
    src.sort(key=lambda v: (v[0], v[1]))
    merged = []
    for pi, y, items in src:
        if merged and merged[-1][0] == pi and abs(merged[-1][1] - y) <= 5.0:
            merged[-1][2].extend(items)
            merged[-1][2].sort(key=lambda s: s["x"])
        else:
            merged.append([pi, y, list(items)])

    # ------------------------------------------------------------------
    # 2. labels via character stream, then embedded [N] totals
    # ------------------------------------------------------------------
    rows = []
    for pi, y, items in merged:
        label, atoms, rest = split_label(items, block.get("n"))
        content = []
        for s, t, x in rest:
            emb = EMBED_TOTAL.match(t)
            if emb and emb.group(1).strip():
                prefix = emb.group(1).strip()
                tot = int(emb.group(2))
                content.append({"s": s, "t": prefix, "x": x, "emb": False})
                content.append(
                    {"s": s, "t": "[%d]" % tot, "x": _embedded_x(s, t, prefix), "emb": True}
                )
            else:
                content.append({"s": s, "t": t, "x": x, "emb": False})
        rows.append({"pi": pi, "y": y, "label": label, "items": content})

    # ------------------------------------------------------------------
    # 3. infer columns
    # ------------------------------------------------------------------
    def cx_of(it):
        bb = it["s"].get("bbox")
        if bb and abs(bb[0] - it["x"]) < 0.8:
            return (bb[0] + bb[2]) / 2.0
        size = it["s"].get("size", 9.0)
        return it["x"] + max(len(it["t"]) * size * 0.45, 2.0) / 2.0

    # 3a. numeric total candidates: isolated clusters of 1..20 values
    num_pts = []
    num_items = []
    for ri, row in enumerate(rows):
        for it in row["items"]:
            ni = num_info(it["t"])
            x = it["x"]
            if ni is None or x < 228 or x > 545:
                continue
            if ni[1] is False and not it["emb"] and x < 250:
                continue
            # isolation: no adjacent prose word on the same row
            near = False
            for o in row["items"]:
                if o is it:
                    continue
                if abs(o["x"] - x) <= 16 and WORDY.search(o["t"]) and o["t"].strip() not in DECOR:
                    near = True
                    break
            it["num_iso"] = not near
            it["num_brack"] = ni[1] or it["emb"]
            if not near or it["num_brack"]:
                num_pts.append((x, ri, ni[0], ni[1] or it["emb"], not near))
                num_items.append((x, ri, ni[0], ni[1] or it["emb"], not near, it))
    total_cands = []
    if num_pts:
        for c in cluster_x(num_pts, 9):
            rws = sorted(set(p[1] for p in c))
            xs = sorted(p[0] for p in c)
            med = xs[len(xs) // 2]
            iso = len(set(p[1] for p in c if p[4]))
            brack = sum(1 for p in c if p[3])
            all_iso = iso == len(rws)
            if len(rws) >= 2:
                mixed = 0 < brack < len(rws)
                if (iso >= 1 or brack >= 1) and not mixed:
                    total_cands.append({"med": med, "rows": len(rws), "iso": iso,
                                        "brack": brack, "all_iso": all_iso, "single": False})
            elif len(rws) == 1 and med >= 240:
                p = c[0]
                row = rows[p[1]]
                has_left = any(
                    o is not None and o["x"] < med - 15 and o["t"]
                    for o in row["items"]
                ) or row["label"] is not None
                if p[4] and has_left and not p[3]:
                    total_cands.append({"med": med, "rows": 1, "iso": 1,
                                        "brack": 0, "all_iso": True, "single": True})

    # 3b. code column + joint pairing with a numeric total column
    code_pts = []
    code_items = []
    for ri, row in enumerate(rows):
        for it in row["items"]:
            if is_code(it["t"]) and it["x"] >= 150:
                code_pts.append((it["x"], ri, it["t"]))
                code_items.append((it["x"], ri, it["t"], it))
    code_clusters = []
    for c in cluster_x(code_pts, 12):
        rws = set(p[1] for p in c)
        xs = sorted(p[0] for p in c)
        code_clusters.append((xs[len(xs) // 2], len(rws)))
    mixed_cands = []
    if num_items and code_items:
        mark_pts = []
        for x, ri, val, brack, iso, it in num_items:
            mark_pts.append((cx_of(it), ri, "num", val, it))
        for x, ri, t, it in code_items:
            mark_pts.append((cx_of(it), ri, "code", code_value(t), it))
        for c in cluster_x(mark_pts, 12, maxw=28):
            kinds = set(p[2] for p in c)
            if "num" not in kinds or "code" not in kinds:
                continue
            rws = set(p[1] for p in c)
            xs = sorted(p[4]["x"] for p in c)
            mixed_cands.append({
                "left": xs[len(xs) // 2],
                "rows": len(rws),
                "nums": sum(1 for p in c if p[2] == "num"),
                "codes": sum(1 for p in c if p[2] == "code"),
            })

    cands = []  # (heuristic key, code_x, total_x, mixed_left)
    if code_clusters:
        for cmed, crows in code_clusters:
            for t in total_cands:
                d = t["med"] - cmed
                if -115 <= d <= -8:
                    side = "L"
                elif 8 <= d <= 46:
                    side = "R"
                else:
                    continue
                if side == "L" and t["rows"] >= 2:
                    tier = 3
                elif side == "R" and t["all_iso"] and t["rows"] >= 2:
                    tier = 2
                elif t["all_iso"]:
                    tier = 1
                else:
                    tier = 0
                key = (tier, t["all_iso"], t["brack"], t["rows"], t["iso"],
                       -abs(d), crows, cmed)
                cands.append((key, cmed, t["med"], None))
            cands.append(((-1, False, 0, 0, 0, 0, crows, cmed), cmed, None, None))
    else:
        for t in total_cands:
            if t["single"]:
                continue
            key = (t["all_iso"], t["brack"], t["rows"], t["iso"], 0, 0, 0, t["med"])
            cands.append((key, None, t["med"], None))
    if not cands:
        cands = [((0, False, 0, 0, 0, 0, 0, 0), None, None, None)]
    seen = set()
    uniq = []
    for c in sorted(cands, key=lambda c: c[0], reverse=True):
        k = (c[1] is not None, None if c[1] is None else round(c[1]),
             None if c[2] is None else round(c[2]))
        if k in seen:
            continue
        seen.add(k)
        uniq.append(c)
    cands = uniq
    for mc in sorted(mixed_cands, key=lambda m: (m["rows"], m["nums"] + m["codes"]),
                     reverse=True):
        cands.append(((-2, False, 0, mc["rows"], mc["nums"], 0, 0, 0),
                      None, None, mc["left"]))

    # ------------------------------------------------------------------
    # 4-5. classify + build rows.  Normally marks come from printed totals
    # when a total column exists; fall back to the code column when the
    # printed total disagrees with the QP total but the codes agree, and
    # try each candidate column pairing so an exact match with the QP
    # total wins.
    # ------------------------------------------------------------------
    def code_mode_of(x, code_x_):
        if code_x_ is None:
            return False
        if abs(x - code_x_) <= 15:
            return True
        if x < code_x_ - 15 and x > 200:
            return True
        return False

    def classify(code_x, total_x, strip_total_x):
        use_total = total_x is not None and strip_total_x is None
        if use_total and code_x is not None:
            mark_lo, mark_hi = min(total_x, code_x), max(total_x, code_x)
        elif use_total:
            mark_lo = mark_hi = total_x
        elif code_x is not None:
            mark_lo = mark_hi = code_x
        else:
            mark_lo = mark_hi = None
        rows2 = []
        for row in rows:
            ans, notes = [], []
            total_val = None
            code_sum = 0
            for it in row["items"]:
                t, x = it["t"], it["x"]
                if is_code(t) and x >= 140 and not it["emb"]:
                    if code_mode_of(x, code_x):
                        code_sum += code_value(t)
                    if use_total:
                        if mark_lo - 14 <= x <= mark_hi + 15:
                            continue
                        if x > mark_hi:
                            continue
                        if x >= 200:
                            continue
                        ans.append(t)
                        continue
                    if code_x is not None:
                        if abs(x - code_x) <= 15:
                            continue
                        if x > code_x + 15:
                            continue
                        # code glued at the end of an answer token stream
                        if x > 200:
                            continue
                        ans.append(t)
                        continue
                if strip_total_x is not None:
                    if is_num(t) and abs(x - strip_total_x) <= 9:
                        continue
                if use_total:
                    if (is_num(t) and abs(x - total_x) <= 9
                            and (it.get("num_iso") or it.get("num_brack"))):
                        total_val = (total_val or 0) + num_value(t)
                        continue
                    if x < mark_lo - 4:
                        ans.append(t)
                        continue
                    if x <= mark_hi + 16:
                        # mark zone: drop decorations and stray numerals
                        if is_num(t) or t in DECOR or len(t) == 1:
                            continue
                        if WORDY.search(t):
                            notes.append(t)
                        continue
                    notes.append(t)
                    continue
                # ---- no total column
                if code_x is None:
                    if is_num(t) and t.strip().startswith("["):
                        # bracketed row total printed inline; ignore in text
                        continue
                    ans.append(t)
                    continue
                if x < code_x - 7:
                    m = TRAIL_CODE.match(t)
                    if m:
                        bbox = it["s"].get("bbox") or (0, 0, 0, 0)
                        if bbox[2] >= code_x - 28:
                            ans.append(m.group(1).strip())
                            code_sum += code_value(m.group(2))
                            continue
                    ans.append(t)
                elif x <= code_x + 15:
                    if is_num(t) or t in DECOR or len(t) <= 1:
                        continue
                    notes.append(t)
                else:
                    if is_num(t) or is_code(t):
                        continue
                    notes.append(t)
            answer = re.sub(r"\s{2,}", " ", " ".join(ans)).strip()
            note_txt = re.sub(r"\s{2,}", " ", " ".join(notes)).strip()
            part = row["label"]
            if part is None and answer:
                glued = re.match(r"^(\d{1,2})\s*\(\s*([a-z]{1,2})\s*\)\s*(.*)$", answer)
                if glued and int(glued.group(1)) == block.get("n"):
                    part, answer = "(%s)" % glued.group(2), glued.group(3).strip()
            r2 = dict(row)
            r2.update(part=part, answer=answer, notes=note_txt,
                      total=total_val, codes=code_sum)
            rows2.append(r2)
        return rows2

    def build_mixed(rows2):
        out = []

        def add_row(part, answer, notes, marks):
            out.append({"part": part, "answer": answer, "notes": notes, "marks": marks})

        def row_mark(r):
            return r["total"] if r["total"] is not None else r["codes"]

        labelled = [r for r in rows2 if r["part"]]
        if labelled:
            groups = {id(r): [] for r in labelled}
            for r in rows2:
                if r["part"]:
                    groups[id(r)].append(r)
                else:
                    tgt = min(labelled, key=lambda lr: (abs(lr["y"] - r["y"]), lr["y"] > r["y"]))
                    groups[id(tgt)].append(r)
            for lr in sorted(labelled, key=lambda r: r["y"]):
                g = sorted(groups[id(lr)], key=lambda r: r["y"])
                ans = re.sub(r"\s{2,}", " ", " ".join(x["answer"] for x in g if x["answer"])).strip()
                nts = re.sub(r"\s{2,}", " ", " ".join(x["notes"] for x in g if x["notes"])).strip()
                marks = sum(row_mark(x) for x in g)
                if not ans and not nts and not marks:
                    continue
                add_row(lr["part"], ans, nts, marks or None)
        else:
            ans = re.sub(r"\s{2,}", " ", " ".join(x["answer"] for x in rows2 if x["answer"])).strip()
            nts = re.sub(r"\s{2,}", " ", " ".join(x["notes"] for x in rows2 if x["notes"])).strip()
            marks = sum(row_mark(x) for x in rows2)
            if ans or nts or marks:
                add_row(None, ans, nts, marks or None)
        return out

    def build(rows2, use_total):
        out = []

        def add_row(part, answer, notes, marks):
            out.append({"part": part, "answer": answer, "notes": notes, "marks": marks})

        if use_total:
            cells, cur = [], []
            last_text_idx = max(
                [i for i, r in enumerate(rows2) if r["answer"] or r["notes"] or r["part"]]
                or [-1]
            )
            for ri, row in enumerate(rows2):
                has_content = bool(row["answer"] or row["notes"] or row["part"])
                if row["total"] is not None and not has_content and ri > last_text_idx:
                    continue
                cur.append(row)
                if row["total"] is not None:
                    cells.append(cur)
                    cur = []
            if cur:
                cells.append(cur)
            cell_totals = []
            running = 0
            for cell in cells:
                t = None
                for r in cell:
                    if r["total"] is not None:
                        t = (t or 0) + r["total"]
                if t is not None and qmarks is not None and running > 0 and running + t > qmarks:
                    t = None  # grand total guard
                elif t is not None:
                    running += t
                cell_totals.append(t)
            for cell, cell_total in zip(cells, cell_totals):
                labelled = [r for r in cell if r["part"]]
                if labelled:
                    groups = {id(r): [] for r in labelled}
                    for r in cell:
                        if r["part"]:
                            groups[id(r)].append(r)
                        else:
                            tgt = min(labelled, key=lambda lr: (abs(lr["y"] - r["y"]), lr["y"] > r["y"]))
                            groups[id(tgt)].append(r)
                    first = True
                    for lr in sorted(labelled, key=lambda r: r["y"]):
                        g = sorted(groups[id(lr)], key=lambda r: r["y"])
                        ans = " ".join(x["answer"] for x in g if x["answer"]).strip()
                        nts = " ".join(x["notes"] for x in g if x["notes"]).strip()
                        ans = re.sub(r"\s{2,}", " ", ans)
                        nts = re.sub(r"\s{2,}", " ", nts)
                        marks = cell_total if first else None
                        first = False
                        if not ans and not nts and marks is None:
                            continue
                        add_row(lr["part"], ans, nts, marks)
                else:
                    ans = " ".join(x["answer"] for x in cell if x["answer"]).strip()
                    nts = " ".join(x["notes"] for x in cell if x["notes"]).strip()
                    ans = re.sub(r"\s{2,}", " ", ans)
                    nts = re.sub(r"\s{2,}", " ", nts)
                    if not ans and not nts and cell_total is None:
                        continue
                    if out and out[-1]["part"] is not None:
                        if ans:
                            out[-1]["answer"] = (out[-1]["answer"] + " " + ans).strip()
                        if nts:
                            out[-1]["notes"] = (out[-1]["notes"] + " " + nts).strip()
                        if cell_total:
                            out[-1]["marks"] = (out[-1]["marks"] or 0) + cell_total
                    else:
                        add_row(None, ans, nts, cell_total)
        else:
            labelled = [r for r in rows2 if r["part"]]
            if labelled:
                groups = {id(r): [] for r in labelled}
                for r in rows2:
                    if r["part"]:
                        groups[id(r)].append(r)
                    else:
                        tgt = min(labelled, key=lambda lr: (abs(lr["y"] - r["y"]), lr["y"] > r["y"]))
                        groups[id(tgt)].append(r)
                for lr in sorted(labelled, key=lambda r: r["y"]):
                    g = sorted(groups[id(lr)], key=lambda r: r["y"])
                    ans = re.sub(r"\s{2,}", " ", " ".join(x["answer"] for x in g if x["answer"])).strip()
                    nts = re.sub(r"\s{2,}", " ", " ".join(x["notes"] for x in g if x["notes"])).strip()
                    marks = sum(x["codes"] for x in g)
                    if not ans and not nts and not marks:
                        continue
                    add_row(lr["part"], ans, nts, marks or None)
            else:
                ans = re.sub(r"\s{2,}", " ", " ".join(x["answer"] for x in rows2 if x["answer"])).strip()
                nts = re.sub(r"\s{2,}", " ", " ".join(x["notes"] for x in rows2 if x["notes"])).strip()
                marks = sum(x["codes"] for x in rows2)
                if ans or nts or marks:
                    add_row(None, ans, nts, marks or None)
        return out

    def evaluate(code_x, total_x, mixed_left=None):
        """Return (out, total_sum, code_sum) for one column choice."""
        if mixed_left is not None:
            cl = classify(mixed_left, mixed_left, None)
            out = build_mixed(cl)
            return out, sum(r["marks"] or 0 for r in out), sum(r["codes"] for r in cl)
        if total_x is not None:
            cl = classify(code_x, total_x, None)
            out = build(cl, True)
            s = sum(r["marks"] or 0 for r in out)
            code_total = sum(r["codes"] for r in cl)
            if qmarks is not None and s == qmarks:
                return out, s, code_total
            if qmarks is not None and code_total == qmarks and code_total > 0:
                cl2 = classify(code_x, total_x, total_x)
                out2 = build(cl2, False)
                s2 = sum(r["marks"] or 0 for r in out2)
                if s2 == qmarks:
                    return out2, s2, code_total
            return out, s, code_total
        cl = classify(code_x, None, None)
        out = build(cl, False)
        return out, sum(r["marks"] or 0 for r in out), sum(r["codes"] for r in cl)

    best = None
    for key, c_x, t_x, m_x in cands:
        out, total_sum, code_sum = evaluate(c_x, t_x, m_x)
        if m_x is not None and total_sum == qmarks and total_sum > 0:
            score = 2
        elif t_x is not None and m_x is None and total_sum == qmarks and total_sum > 0:
            score = 3
        elif code_sum == qmarks and code_sum > 0:
            score = 2
        elif total_sum == qmarks and total_sum > 0:
            score = 1
        else:
            score = 0
        if best is None or score > best[0]:
            best = (score, out, c_x, t_x, m_x)
            if score == 3:
                break
    _, out, code_x, total_x, mixed_x = best

    parse7_last.clear()
    parse7_last.update(code_x=code_x, total_x=total_x, mixed_x=mixed_x)
    if DEBUG:
        cc = [(round(m), r) for m, r in code_clusters]
        tc = [(round(t["med"]), t["rows"], t["iso"], t["brack"]) for t in total_cands]
        parse7_last.update(cc=cc, tc=tc)
    return out
