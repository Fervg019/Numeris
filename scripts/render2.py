"""Paper 2 compiler: question sheets + scheme rows from the Final Topicals archive.

The Paper 2 booklets are compilations of whole past-paper questions.  A question
number is a lone numeral in the left margin, printed in mixed faces (Times bold,
Kodchiang, Arial, Kokila).  Numbers are sequential within a compilation, so the
starts are recovered as the longest 1,2,3,... chain in reading order rather than
by font, which keeps axis labels and matrix entries out.

Output: data/raw-bank-p2/<slug>.json
"""

import json
import os
import re
import sys

import pymupdf

import render
import parse7

HERE = os.path.dirname(os.path.abspath(__file__))

# The archive and output directory can be overridden.
BASE = os.environ.get("NUMERIS_P2_SOURCE", r"C:\Users\DELL\Desktop\Olevel\Olevel Math\Topicals\WORKSHEETS-20260619T144833Z-3-001\WORKSHEETS\O level P2\Final Topicals")
OUT = os.environ.get(
    "NUMERIS_P2_OUT", os.path.normpath(os.path.join(HERE, "..", "data", "raw-bank-p2"))
)

X0, X1 = 22.0, 590.0
MIN_Q_SIZE = 10.0


# --------------------------------------------------------------------------
# files
# --------------------------------------------------------------------------

SCHEME_TOKENS = re.compile(r"\b(?:B1|B2|M1|M2|A1|FT|oe|soi|cao|isw)\b")


def scheme_score(path):
    """Marks per 1000 characters; a scheme scores far higher than a paper."""
    try:
        doc = pymupdf.open(path)
    except Exception:
        return 0.0
    text = "".join(page.get_text("text") for page in doc)
    return len(SCHEME_TOKENS.findall(text)) * 1000.0 / (len(text) or 1)


def pair(folder):
    fs = [f for f in os.listdir(folder) if f.lower().endswith(".pdf")]
    ms = [f for f in fs if re.search(r"\bms\b", f.lower()) or "mark" in f.lower()]
    qp = [f for f in fs if f not in ms]
    qp = qp[0] if qp else None
    ms = ms[0] if ms else None
    # a few folders in the archive have the two files the wrong way round
    if qp and ms:
        sq = scheme_score(os.path.join(folder, qp))
        sm = scheme_score(os.path.join(folder, ms))
        if sq > sm + 4:
            qp, ms = ms, qp
    return qp, ms


def is_noise(s):
    t = render.clean(s["t"]).strip()
    if not t:
        return True
    if "UCLES" in t:
        return True
    if re.match(r"^\d{4}/[0-9O]{1,2}/", t):
        return True
    if re.fullmatch(r"(Turn over|BLANK PAGE|©.*)", t, re.I):
        return True
    return False


def page_spans(page):
    return [s for s in render.spans(page) if not is_noise(s)]


# --------------------------------------------------------------------------
# question starts
# --------------------------------------------------------------------------

NUM_RE = re.compile(r"^(\d{1,2})(?![0-9])")

# Cambria Math stores its matrix and vector brackets in the private use area;
# the text layer then gives back glyphs no web font can draw
PUA_RE = re.compile("[\ue000-\uf8ff]")


def number_only(t):
    """True when a span is just a question number (optionally a part label)."""
    t = t.strip()
    m = NUM_RE.match(t)
    if not m:
        return None
    rest = t[m.end():].strip()
    if not rest:
        return int(m.group(1))
    if re.fullmatch(r"\(?[a-z]\)?", rest) and not re.fullmatch(r"\([a-z]\)", rest):
        return int(m.group(1))
    if re.fullmatch(r"\([a-z]\)", rest):
        return int(m.group(1))
    return None


PART = re.compile(r"^\s*(?:\([a-z]\)|[a-z]\)|\([ivx]{1,4}\))\s*")


def row_number(items, strict=False):
    """Read a question number from a row, joining digits the PDF splits apart.

    The compilers print two-digit numbers as a Times bold tens digit followed by
    a Kodchiang unit digit a few points to its right, so '13' arrives as '1'+'3'.
    Scheme rows also glue the part label to the number ('7(b)(i)'), while question
    rows may glue the first words of the question to it ('11 (a) A').
    """
    if not items:
        return None, None
    s = items[0]
    t = render.clean(s["t"]).strip()
    m = re.match(r"^(\d{1,2})(?![0-9])", t)
    if not m:
        return None, None
    num = m.group(1)
    if len(num) == 1 and len(items) > 1:
        o = items[1]
        ot = render.clean(o["t"]).strip()
        if (
            re.fullmatch(r"\d", ot)
            and abs(o["y"] - s["y"]) <= 2.0
            and 0 <= o["x"] - s["x"] <= 8
            and o["size"] >= 9.5
            and s["size"] >= 9.5
        ):
            num = num + ot
    rest = t[m.end():].strip()
    # a part label can be split across spans: '1(' + 'a)(i)' or '8(a' + ')(i)'
    j = 1
    while rest.count("(") > rest.count(")") and j < len(items) and j < 3:
        o = items[j]
        if o["x"] - s["x"] > 26:
            break
        rest += render.clean(o["t"]).strip()
        j += 1
    if strict:
        while PART.match(rest):
            rest = PART.sub("", rest, count=1).strip()
        ok = not rest
    else:
        ok = not rest or bool(PART.match(rest))
    return (int(num), s["x"]) if ok else (None, None)


def rows_of(sp):
    rows = []
    for s in sorted(sp, key=lambda s: (s["y"], s["x"])):
        for r in rows:
            if abs(r["y"] - s["y"]) <= 3.0:
                r["items"].append(s)
                break
        else:
            rows.append({"y": s["y"], "items": [s]})
    return rows


def candidates(doc):
    out = []
    for pi in range(1, doc.page_count):
        page = doc[pi]
        sp = page_spans(page)
        rows = rows_of(sp)
        for r in rows:
            items = sorted(r["items"], key=lambda s: s["x"])
            if not items:
                continue
            s = items[0]
            num, nx = row_number(items)
            if num is None or num < 1 or num > 120:
                continue
            if s["size"] < MIN_Q_SIZE or s["x"] > 132:
                continue
            face = s["font"].lower()
            q = 0.0
            if "bold" in face or "kokila" in face or "kodchiang" in face:
                q += 3
            if s["size"] >= 13:
                q += 2
            if s["x"] <= 100:
                q += 1
            # whitespace above the number, within the left column
            above = [
                o for o in sp
                if o["y"] < r["y"] - 2 and o["x"] < 220 and o["y"] > r["y"] - 220
            ]
            if not above:
                q += 2
            out.append({"pi": pi, "y": r["y"], "x": s["x"], "num": num, "q": q})
    return out


def chain(cands, limit=None, gapmax=1, allow_equal=False):
    """Longest 1..n chain in reading order, ties broken by typographic quality.

    A single missing scheme (one question the archive never printed an answer
    for) would otherwise cut the chain short, so a jump of two is allowed at
    the cost of quality.  Longer jumps stay broken: they mean the page order
    is not the question order.
    """
    if limit:
        cands = [c for c in cands if c["num"] <= limit]
    cands = sorted(cands, key=lambda c: (c["pi"], c["y"], c["x"]))
    best = []
    for i, c in enumerate(cands):
        if c["num"] == 1:
            best.append((1, c["q"], [i]))
            continue
        prev = None
        for j in range(i):
            gap = c["num"] - cands[j]["num"]
            if best[j][0] > 0 and (0 if allow_equal else 1) <= gap <= gapmax:
                score = (best[j][0], best[j][1] - (6 if gap == 2 else 0))
                if prev is None or score > (best[prev][0], best[prev][1]):
                    prev = j
        if prev is None:
            best.append((0, 0, []))
        else:
            penalty = 6 * max(0, c["num"] - cands[prev]["num"] - 1)
            best.append(
                (
                    best[prev][0] + 1,
                    best[prev][1] + c["q"] - penalty,
                    best[prev][2] + [i],
                )
            )
    if not best:
        return []
    top = max(best, key=lambda b: (b[0], b[1]))
    return [cands[i] for i in top[2]]


# --------------------------------------------------------------------------
# scheme blocks
# --------------------------------------------------------------------------

def ms_starts(doc):
    """Rows that begin a scheme block: a numeral in the left column, then part labels.

    The compiled schemes keep the numbering of the source papers, so the values
    jump and repeat.  Only their order is meaningful, which is why the caller
    assigns 1..n by position.  Consecutive rows that repeat a number on one page
    are the parts of one question ('7', then '7(a)(ii)' as separate table rows).
    """
    out = []
    for pi in range(1, doc.page_count):
        page = doc[pi]
        sp = render.scheme_spans(page)
        if not sp:
            continue
        # the question-number column sits at the table's left edge, which moves
        # from paper to paper, so measure it against this page's content margin
        left = min(s["x"] for s in sp if s["size"] >= 9 and s["y"] > 40)
        for r in rows_of(sp):
            items = sorted(r["items"], key=lambda s: s["x"])
            if not items:
                continue
            s = items[0]
            num, nx = row_number(items, strict=True)
            if num is None or num < 1 or num > 120:
                continue
            if s["size"] < 9.0 or s["x"] > 205:
                continue
            face = s["font"].lower()
            q = 0.0
            if "bold" in face or "kokila" in face:
                q += 2
            if s["size"] >= 13:
                q += 2
            # a genuine question-start row has a part label just to the right
            # of its number ('2 (a) ...', '3 (i) ...'); stray numerals inside
            # answer workings and stacked fractions do not
            has_label = False
            for o in items[1:]:
                if o["x"] - s["x"] > 64:
                    break
                ot = render.clean(o["t"]).strip()
                if re.match(r"^\(?[a-z]\)", ot) or re.match(r"^\(?[ivx]{1,4}\)", ot):
                    has_label = True
                    break
            if has_label:
                q += 3
            if s["x"] <= left + 42:
                q += 1
            # numerals far from the table's left edge are content (fraction
            # numerators, marks in working) unless the row carries a real
            # part label or heavy question-number typography
            if s["x"] > left + 55 and not has_label and q < 2:
                continue
            out.append({"pi": pi, "y": r["y"], "x": s["x"], "num": num, "q": q})
    # collapse repeated rows of the same question on one page: keep the
    # strongest candidate (a repeated '7' / '7(a)(ii)' row is one start)
    out.sort(key=lambda c: (c["pi"], c["num"], c["y"]))
    dedup = []
    for c in out:
        if dedup and dedup[-1]["pi"] == c["pi"] and dedup[-1]["num"] == c["num"] and c["y"] - dedup[-1]["y"] < 120:
            if c["q"] > dedup[-1]["q"]:
                dedup[-1] = c
        else:
            dedup.append(c)
    dedup.sort(key=lambda c: (c["pi"], c["y"], c["x"]))
    return dedup


def scheme_blocks(doc, limit=None):
    starts = chain(ms_starts(doc), limit)
    blocks = []
    for i, st in enumerate(starts):
        nxt = starts[i + 1] if i + 1 < len(starts) else None
        rows = []
        for pi in range(st["pi"], (nxt["pi"] + 1) if nxt else doc.page_count):
            page = doc[pi]
            sp = render.scheme_spans(page)
            for r in rows_of(sp):
                if pi == st["pi"] and r["y"] < st["y"] - 4:
                    continue
                if nxt and pi == nxt["pi"] and r["y"] >= nxt["y"] - 4:
                    continue
                rows.append((pi, r))
        blocks.append({"n": st["num"], "start": st, "rows": rows})
    return blocks


def parse_block(block, doc):
    """Turn a scheme block into answer rows using the mark-code column."""
    rows = block["rows"]
    codes = []
    for pi, r in rows:
        for s in r["items"]:
            t = render.clean(s["t"]).strip()
            if re.fullmatch(r"[A-Z]{1,3}\d{1,2}", t):
                codes.append(s["x"])
    mark_x = sorted(codes)[len(codes) // 2] if codes else None

    out = []
    for pi, r in rows:
        items = sorted(r["items"], key=lambda s: s["x"])
        text = " ".join(render.clean(s["t"]).strip() for s in items)
        if not text.strip():
            continue
        part = None
        for s in items:
            m = re.match(r"^(\([a-z]\)|\(i+v?x?\)|\d{1,2}\))", render.clean(s["t"]).strip())
            if m and s["x"] < 140:
                part = m.group(1)
                break
        answer, notes, marks = [], [], 0
        seen_part = False
        for s in items:
            t = render.clean(s["t"]).strip()
            if (
                s is items[0]
                and block["n"]
                and s["x"] < 140
                and re.fullmatch(r"\d{1,2}", t)
            ):
                continue
            m = re.fullmatch(r"[A-Z]{1,3}\d{1,2}", t)
            if m:
                marks += int(re.search(r"\d{1,2}$", t).group(0))
                seen_part = False
                continue
            if part and not seen_part and t.startswith(part):
                seen_part = True
                t = t[len(part):].strip()
                if not t:
                    continue
            if mark_x is not None and s["x"] > mark_x - 6:
                # the part-mark total (and any stray symbols) live right of the
                # comments column; never let them leak into the answer text
                notes.append(t)
                continue
            # a bare numeral past the answer column is the printed mark total,
            # not part of the answer
            if s["x"] > 325 and re.fullmatch(r"\(?\d{1,2}\)?", t):
                continue
            answer.append(t)
        answer = re.sub(r"\s{2,}", " ", " ".join(a for a in answer if a)).strip()
        notes = re.sub(r"\s{2,}", " ", " ".join(notes)).strip()
        if part is None:
            # the printed mark total can be glued to the part label
            glued = re.match(r"^\d{1,2}\s*\(\s*([a-z]{1,2})\s*\)\s*(.*)$", answer)
            if glued:
                part, answer = "(%s)" % glued.group(1), glued.group(2).strip()
        # stray exponents and denominators land as a row of bare numerals
        if (
            part is None
            and re.fullmatch(r"\d{1,2}(\s+\d{1,2})*", answer or "x")
            and re.fullmatch(r"\d{1,3}(\s+\d{1,3})*", notes or "x")
        ):
            continue
        if PUA_RE.search(text):
            # the row is a formula the text layer only holds as private-use
            # glyphs; the whole block is cropped instead of transcribing it
            out.append(
                {
                    "part": part,
                    "answer": "",
                    "notes": "",
                    "marks": marks or None,
                    "glyph": True,
                }
            )
            continue
        if not answer and not notes and not marks:
            continue
        out.append({"part": part, "answer": answer, "notes": notes, "marks": marks or None})
    return out


# --------------------------------------------------------------------------
# hand fixes: raster scheme pages and numerals the detector cannot read
# --------------------------------------------------------------------------

# raster scheme pages, cropped per question: (page, y0 fraction, y1 fraction, number)
SCANS = {
    "A33 Trig": [(2, 0.02, 0.665, 3)],
    "A56 Sets Shading Venn Diagrams": [(2, 0.055, 0.525, 5), (2, 0.525, 1.0, 6)],
}

# scheme rows whose printed numeral is glued to text or missing
FORCE = {
    "A23 Locus": [(3, 399.7, 8), (3, 449.0, 9)],
    "A34 Trig With Bearing": [(9, 48.7, 16), (9, 235.4, 17), (9, 448.3, 18)],
    "A73 Linear Problem Solving": [(1, 165.0, 2), (2, 199.3, 6)],
    "A39 Mensuration 2d Shapes": [(9, 650.1, 25)],
    # Q2's first marking row (B1 [1]) sits 19pt above the printed '2 (i)'
    # label row, so the block must start at the marking row
    "A62 Transformation Advanced": [(1, 144.5, 2)],
}

# scheme tables whose printed grid cannot be linearised into rows: show the
# printed block instead
BLOCK_CROP = {
    "A60 Probability Without Tree Diagram": {7},
}

# schemes that keep the source paper's numbers instead of renumbering
MS_BY_PRINTED = {
    "A39 Mensuration 2d Shapes",
}

# scheme blocks with no question in the matching paper (the archive kept an
# extra table from the source paper, so its numbering runs one ahead)
MS_SKIP = {
    "A39 Mensuration 2d Shapes": {24},
}


def raster_pages(doc):
    """Pages printed as one big scan: their text layer is unusable."""
    out = set()
    for pi in range(1, doc.page_count):
        page = doc[pi]
        area = page.rect.width * page.rect.height
        cov = sum(
            (i["bbox"][2] - i["bbox"][0]) * (i["bbox"][3] - i["bbox"][1])
            for i in page.get_image_info()
        ) / area
        if cov > 0.2 and len(page.get_text().strip()) < 450:
            out.add(pi)
    return out


def scan_rects(doc, name):
    out = {}
    for pi, f0, f1, num in SCANS.get(name, []):
        page = doc[pi]
        r = pymupdf.Rect(16, f0 * page.rect.height, page.rect.width - 16, f1 * page.rect.height)
        out[num] = {"pi": pi, "rect": r}
    return out


def image_blocks(doc):
    """Large pasted picture blocks (whole answer tables / formula pictures)."""
    out = []
    raster = raster_pages(doc)
    for pi in range(1, doc.page_count):
        if pi in raster:
            continue
        page = doc[pi]
        area = page.rect.width * page.rect.height
        imgs = []
        for im in page.get_image_info():
            r = pymupdf.Rect(im["bbox"]) & page.rect
            if r.width < 250 or r.height < 24:
                continue
            if r.width * r.height / area < 0.03:
                continue
            if any(r.x0 < -1 or r.y0 < -1 for _ in [0]):
                pass
            imgs.append(r)
        if not imgs:
            continue
        imgs.sort(key=lambda r: (r.y0, r.x0))
        merged = []
        for r in imgs:
            if (
                merged
                and abs(merged[-1].x0 - r.x0) < 20
                and r.y0 - merged[-1].y1 < 8
                and abs(merged[-1].x1 - r.x1) < 20
            ):
                merged[-1] = pymupdf.Rect(
                    min(merged[-1].x0, r.x0), min(merged[-1].y0, r.y0),
                    max(merged[-1].x1, r.x1), max(merged[-1].y1, r.y1),
                )
            else:
                merged.append(pymupdf.Rect(r))
        rows = rows_of(render.scheme_spans(page))
        for r in merged:
            inrows = [row for row in rows if r.y0 - 6 <= row["y"] <= r.y1 + 6]
            ntok = sum(len(row["items"]) for row in inrows)
            if len(inrows) <= 3 and ntok <= 14:
                out.append({"pi": pi, "rect": r, "y": r.y0, "inrows": inrows})
    return out


def _pic_num(pb):
    for row in pb["inrows"]:
        items = sorted(row["items"], key=lambda s: s["x"])
        if not items or items[0]["x"] > 220:
            continue
        num, nx = row_number(items, strict=True)
        if num and 1 <= num <= 120:
            return num
    return None


def _first_part_of_event(doc, e):
    if e.get("kind") != "text":
        return None
    page = doc[e["pi"]]
    for r in rows_of(render.scheme_spans(page)):
        if abs(r["y"] - e["y"]) <= 1.0:
            items = sorted(r["items"], key=lambda s: s["x"])
            num, nx = row_number(items, strict=True)
            if not num:
                return None
            for it in items:
                t = render.clean(it["t"]).strip()
                if it["x"] <= nx + 1.0:
                    continue
                m = re.match(r"^\(([a-z]{1,2}|[ivx]{1,4})\)", t)
                if m and it["x"] - nx <= 10:
                    return "(" + m.group(1) + ")"
                return None
    return None


def assemble_blocks(name, doc, limit, printed=False):
    """Ordered scheme block descriptors (text, scan, picture or raster crop)."""
    scans = scan_rects(doc, name)
    pics = [
        pb for pb in image_blocks(doc)
        if not any(s["pi"] == pb["pi"] and pb["rect"].intersects(s["rect"]) for s in scans.values())
    ]

    def pic_at(pi, y, margin=10):
        for pb in pics:
            if pb["pi"] == pi and pb["rect"].y0 - margin <= y <= pb["rect"].y1 + margin:
                return pb
        return None

    cands = list(ms_starts(doc))
    for pi, y, num in FORCE.get(name, []):
        cands.append({"pi": pi, "y": y, "x": 0.0, "num": num, "q": 9.0})
    for num, s in scans.items():
        cands.append({"pi": s["pi"], "y": s["rect"].y0, "x": 0.0, "num": num, "q": 10.0})

    starts = chain(cands, None if printed else limit, gapmax=2)
    consecutive = [s["num"] for s in starts] == list(range(1, len(starts) + 1))
    if not printed and limit is not None and len(starts) < limit and not consecutive:
        alt = chain(cands, limit, gapmax=2, allow_equal=True)
        if len(alt) > len(starts):
            starts = alt

    events = []
    for st in starts:
        is_scan = False
        for num, s in scans.items():
            if st["pi"] == s["pi"] and abs(st["y"] - s["rect"].y0) < 2:
                events.append({"kind": "scan", "pi": st["pi"], "y": st["y"], "x": 0.0,
                               "num": st["num"], "scan": s})
                is_scan = True
                break
        if is_scan:
            continue
        pb = pic_at(st["pi"], st["y"])
        if pb is not None:
            if pb.get("claimed"):
                continue
            pb["claimed"] = True
            events.append({"kind": "img", "pi": pb["pi"], "y": pb["y"], "x": 0.0,
                           "num": st["num"], "rect": pb["rect"], "pb": pb})
            continue
        events.append({"kind": "text", "pi": st["pi"], "y": st["y"], "x": st.get("x", 0.0),
                       "num": st["num"], "q": st.get("q", 0.0)})

    for pb in pics:
        if pb.get("claimed"):
            continue
        events.append({"kind": "img", "pi": pb["pi"], "y": pb["y"], "x": 0.0,
                       "num": _pic_num(pb), "rect": pb["rect"], "pb": pb})
    events.sort(key=lambda e: (e["pi"], e["y"], e["x"]))

    # unlabelled pictures: keep only those that fill a real numbering gap
    keep = [True] * len(events)
    i = 0
    while i < len(events):
        if events[i]["kind"] != "img" or events[i]["num"] is not None:
            i += 1
            continue
        j = i
        while j < len(events) and events[j]["kind"] == "img" and events[j]["num"] is None:
            j += 1
        prev = None
        for k in range(i - 1, -1, -1):
            if events[k]["num"] is not None:
                prev = events[k]
                break
        nxt = None
        for k in range(j, len(events)):
            if events[k]["num"] is not None:
                nxt = events[k]
                break
        count = j - i
        if prev is not None and nxt is not None and not printed:
            between_labelled = sum(
                1 for k in range(i - 1, j)
                if events[k]["kind"] == "img" and events[k]["num"] is not None
            )
            gap = nxt["num"] - prev["num"] - 1 - between_labelled
            if gap <= 0:
                for k in range(i, j):
                    keep[k] = False
            elif gap < count:
                for k in range(i + gap, j):
                    keep[k] = False
            base = prev["num"] + 1
            for k in range(i, j):
                if keep[k]:
                    events[k]["num"] = base
                    base += 1
        elif prev is not None and printed:
            for k in range(i, j):
                keep[k] = False
        elif prev is not None:
            base = prev["num"] + 1
            for k in range(i, j):
                if keep[k]:
                    events[k]["num"] = base
                    base += 1
        elif nxt is not None:
            base = max(1, nxt["num"] - count)
            for k in range(i, j):
                if keep[k]:
                    events[k]["num"] = base
                    base += 1
        i = j

    picked = [e for e, k in zip(events, keep) if k]
    picked.sort(key=lambda e: (e["pi"], e["y"]))

    if not printed and limit is not None and len(picked) > limit:
        info = [_first_part_of_event(doc, e) for e in picked]
        changed = True
        while changed and len(picked) > limit:
            changed = False
            for i in range(1, len(picked)):
                a, b = picked[i - 1], picked[i]
                if a.get("num") is not None and a.get("num") == b.get("num") and (
                        info[i] not in (None, "(a)", "(i)")
                        or (a["pi"] == b["pi"] and b["y"] - a["y"] < 320)):
                    picked.pop(i)
                    info.pop(i)
                    changed = True
                    break
        seen = set()
        res, rinfo = [], []
        for e, ip in zip(reversed(picked), reversed(info)):
            if e.get("num") in seen and e.get("num") is not None:
                continue
            seen.add(e.get("num"))
            res.append(e)
            rinfo.append(ip)
        if len(res) >= limit:
            picked = list(reversed(res))
            info = list(reversed(rinfo))
            if len(picked) > limit:
                picked = picked[:limit]
                picked.sort(key=lambda e: (e["pi"], e["y"]))
    if not printed and limit is not None and len(picked) == limit:
        for k, e in enumerate(picked):
            e["num"] = k + 1

    raster = raster_pages(doc)
    out = {}
    for ei, e in enumerate(picked):
        nxt = picked[ei + 1] if ei + 1 < len(picked) else None
        num = e["num"] if e["num"] is not None else (ei + 1)
        end = (nxt["pi"], nxt["y"]) if nxt else None
        if e["kind"] == "scan":
            s = e["scan"]
            out[num] = {"n": num, "img": render.crop(doc[s["pi"]], s["rect"]),
                        "pi": e["pi"], "y": e["y"], "end": end}
            continue
        if e["kind"] == "img":
            r = e["rect"]
            rect = pymupdf.Rect(16, max(r.y0 - 4, 10), doc[e["pi"]].rect.width - 16,
                                min(r.y1 + 4, doc[e["pi"]].rect.height - 10))
            out[num] = {"n": num, "img": render.crop(doc[e["pi"]], rect),
                        "pi": e["pi"], "y": e["y"], "kind": "img", "end": end}
            continue
        if e["pi"] in raster:
            page = doc[e["pi"]]
            y0 = max(e["y"] - 6, 12)
            y1 = (nxt["y"] - 6) if (nxt and nxt["pi"] == e["pi"]) else page.rect.height - 24
            if y1 - y0 < 20:
                y1 = page.rect.height - 24
            out[num] = {"n": num, "img": render.crop(page, pymupdf.Rect(16, y0, page.rect.width - 16, y1)),
                        "pi": e["pi"], "y": e["y"], "end": end}
            continue
        rows = []
        for pi in range(e["pi"], (nxt["pi"] + 1) if nxt else doc.page_count):
            page = doc[pi]
            for r in rows_of(render.scheme_spans(page)):
                if pi == e["pi"] and r["y"] < e["y"] - 14:
                    continue
                if nxt and pi == nxt["pi"] and r["y"] >= nxt["y"] - 14:
                    continue
                rows.append((pi, r))
        out[num] = {"n": num, "rows": rows, "pi": e["pi"], "y": e["y"], "end": end}
    return out


def ms_blocks(name, doc, limit, printed=False):
    """Scheme blocks keyed by question number (the compiled schemes renumber 1..n)."""
    return assemble_blocks(name, doc, limit, printed)


# --------------------------------------------------------------------------
# question sheets
# --------------------------------------------------------------------------

def qp_pages(doc):
    pages = []
    for pi in range(1, doc.page_count):
        page = doc[pi]
        pages.append(
            {
                "pi": pi,
                "h": page.rect.height,
                "spans": [s for s in render.spans(page) if not is_noise(s)],
                "drawings": page.get_drawings(),
                "images": render.page_images(page),
            }
        )
    return pages


QP_FORCE = {
    # question numerals printed inside the paragraph, so the number detector
    # sees a numeral followed by prose instead of a clean left-margin label
    "A27 Histograms": [(17, 71.8, 9), (18, 72.6, 10)],
    # a source-paper number kept by the compiler; it is the seventh question
    "A48 Kinematics Graph": [(9, 55.2, 7)],
    # the compiler skipped 24 (the next block is printed 25)
    "A39 Mensuration 2d Shapes": [(41, 72.4, 24)],
}


def qp_starts(doc, name):
    cands = candidates(doc)
    for pi, y, num in QP_FORCE.get(name, []):
        cands = [
            c for c in cands
            if not (c["pi"] == pi and abs(c["y"] - y) < 4)
        ]
        cands.append({"pi": pi, "y": y, "x": 0.0, "num": num, "q": 14.0})
    return chain(cands, gapmax=2)


def qp_questions(doc, name=None):
    pages = qp_pages(doc)
    starts = qp_starts(doc, name)
    render.X0, render.X1 = X0, X1
    qs = []
    for i, st in enumerate(starts):
        pi, y = st["pi"], st["y"]
        nxt = starts[i + 1] if i + 1 < len(starts) else None
        nxt = (nxt["pi"], nxt["y"]) if nxt else None
        segs = []
        for p in pages:
            if p["pi"] < pi:
                continue
            if nxt and p["pi"] > nxt[0]:
                break
            y0 = y - 16 if p["pi"] == pi else 30
            y1 = nxt[1] - 18 if (nxt and p["pi"] == nxt[0]) else p["h"] - 30
            if y1 - y0 < 12:
                continue
            texts = [s for s in p["spans"] if y0 - 3 <= s["y"] < y1]
            if p["pi"] == pi:
                # the app prints its own question number in the margin; drop the
                # paper's numeral so the sheet never shows a conflicting one
                texts = [
                    s
                    for s in texts
                    if not (
                        abs(s["y"] - y) <= 4
                        and s["x"] < 100
                        and re.fullmatch(r"\d{1,2}", render.clean(s["t"]).strip())
                    )
                ]
            draws = [
                dr for dr in p["drawings"]
                if dr["rect"].y1 > y0
                and dr["rect"].y0 < y1
                and not (dr["rect"].height < 1.5 and dr["rect"].width > 0.6 * (X1 - X0))
            ]
            imgs = [
                im for im in p["images"]
                if pymupdf.Rect(im["bbox"]).y1 > y0 and pymupdf.Rect(im["bbox"]).y0 < y1
            ]
            if not texts and not draws and not imgs:
                continue
            # a filled band with no words is a shading artefact from the scan,
            # not part of the question
            if not (
                texts
                or imgs
                or any(
                    dr["rect"].height >= 24 or dr["rect"].width < 300
                    for dr in draws
                )
            ):
                continue
            bottom = max(
                [s["y"] + 4 for s in texts]
                + [dr["rect"].y1 for dr in draws]
                + [pymupdf.Rect(im["bbox"]).y1 for im in imgs]
                + [y0 + 40]
            )
            y1 = min(y1, bottom + 10)
            segs.append(render.band_svg(doc[p["pi"]], y0, y1, draws, texts, imgs))
        if not segs:
            continue
        marks = 0
        for p in pages:
            if p["pi"] < pi or (nxt and p["pi"] > nxt[0]):
                continue
            for s in p["spans"]:
                if (p["pi"], s["y"]) < (pi, y - 2) or (nxt and (p["pi"], s["y"]) >= nxt):
                    continue
                marks += sum(int(m.group(1)) for m in re.finditer(r"\[(\d{1,2})\]", s["t"]))
        qs.append(
            {
                "n": str(i + 1),
                "marks": marks,
                "svg": segs,
                "text": render.preview(pages, pi, y, nxt),
            }
        )
    # the printed numerals skip and repeat, so number the sheets by position
    for i, q in enumerate(qs):
        q["n"] = str(i + 1)
    return qs


# --------------------------------------------------------------------------
# build
# --------------------------------------------------------------------------

TITLES = {
    "A12 Circles Hard": "Circle theorems, extended",
    "A13 Co-Ordinate Geometry": "Coordinate geometry",
    "A14 SHADING INEQUALITIES": "Inequalities and regions",
    "A21 DAILY MATHS": "Everyday arithmetic",
    "A23 Locus": "Loci and constructions",
    "A24 LIMITS OF ACCURACY": "Limits of accuracy",
    "A25 Hcf Lcm": "HCF and LCM",
    "A26 Mean Mode Median": "Mean, median and mode",
    "A27 Histograms": "Histograms",
    "A28 Pie Charts": "Pie charts",
    "A29 Maps And Scale": "Maps and scale",
    "A3 FUNCTIONS": "Functions",
    "A30 CUMULATIVE FREQUENCY": "Cumulative frequency",
    "A32 Scatter Plot": "Scatter graphs",
    "A33 Trig": "Trigonometry",
    "A34 Trig With Bearing": "Trigonometry with bearings",
    "A35 Trig With Obtuse Angle": "Trigonometry with obtuse angles",
    "A39 Mensuration 2d Shapes": "Mensuration of plane shapes",
    "A4 Matrices": "Matrices",
    "A40 Mensuration Cylinder": "Cylinders",
    "A42 MENSURATION CONE": "Cones",
    "A43 MENSURATION SPHERE": "Spheres",
    "A45 Kinematics Simple": "Kinematics",
    "A48 Kinematics Graph": "Kinematics from graphs",
    "A49 NUMBER SEQUENCES WITH TABLES": "Number sequences from tables",
    "A5 Matrices With Transformation": "Matrices and transformations",
    "A50 Number Sequences with Equations": "Number sequences from equations",
    "A52 GRAPHICAL SOLUTIONS WITH MENSURATION": "Graphical solutions with mensuration",
    "A55 Quadratic Equation Solving And Algebra": "Quadratics and algebra",
    "A56 Sets Shading Venn Diagrams": "Sets and Venn diagrams",
    "A57 Sets Scenario Based": "Sets in context",
    "A58 Sets Listing": "Sets and listing",
    "A59 Probability With Tree Diagram": "Probability with tree diagrams",
    "A60 Probability Without Tree Diagram": "Probability without tree diagrams",
    "A61 TRANSFORMATION SIMPLE": "Transformations",
    "A62 Transformation Advanced": "Transformations, extended",
    "A65 Vectors Advanced": "Vectors, extended",
    "A66 VECTORS POSITION VECTOR": "Position vectors",
    "A67 Symmetry": "Symmetry",
    "A68 POLYGONS": "Polygons",
    "A69 SIMILAR TRIANGLES": "Similar triangles",
    "A70 CONGRUENT TRIANGLES": "Congruent triangles",
    "A73 Linear Problem Solving": "Linear equations in context",
    "A74 TRIG WITH RIGHT ANGLE TRIANGLES": "Right-angled trigonometry",
    "A75 MENSURATION WITH CONE AND SPHERE": "Cones and spheres",
    "A76 GRAPHICAL SOLUTIONS WITH FUNCTIONS": "Graphical solutions with functions",
    "A77 Mensuration With Pyramid": "Pyramids",
    "A78 Histogram and Cumulative Frequency": "Histograms and cumulative frequency",
    "A79 PATTERNS": "Patterns",
    "A8 Standard Form Scenario Based": "Standard form in context",
    "A80 PATTERNS AND SEQUENCES": "Patterns and sequences",
}

BLURBS = {
    "A12 Circles Hard": "The harder circle theorems: tangents, alternate segment, and multi-step angle chases.",
    "A13 Co-Ordinate Geometry": "Gradients, lengths, midpoints and the equation of a line.",
    "A14 SHADING INEQUALITIES": "Regions bounded by linear inequalities, and reading them off a grid.",
    "A21 DAILY MATHS": "Money, timetables, best buys and the arithmetic of everyday situations.",
    "A23 Locus": "Constructions, perpendicular and angle bisectors, and shaded loci.",
    "A24 LIMITS OF ACCURACY": "Upper and lower bounds, rounding error and sensible answers.",
    "A25 Hcf Lcm": "Prime factors, highest common factor and lowest common multiple in context.",
    "A26 Mean Mode Median": "Averages from lists and frequency tables, including grouped data.",
    "A27 Histograms": "Frequency density, unequal class widths and reading a histogram.",
    "A28 Pie Charts": "Angles, proportions and totals from a pie chart.",
    "A29 Maps And Scale": "Scale drawings, map distances and real-world lengths.",
    "A3 FUNCTIONS": "Function notation, composite and inverse functions.",
    "A30 CUMULATIVE FREQUENCY": "Ogive curves, quartiles, interquartile range and box plots.",
    "A32 Scatter Plot": "Correlation, lines of best fit and using them to estimate.",
    "A33 Trig": "Sine rule, cosine rule and area of a triangle.",
    "A34 Trig With Bearing": "Bearings combined with the sine and cosine rules.",
    "A35 Trig With Obtuse Angle": "The ambiguous case and obtuse angles in triangle problems.",
    "A39 Mensuration 2d Shapes": "Arcs, sectors, segments and areas of composite shapes.",
    "A4 Matrices": "Matrix arithmetic, determinants and inverses.",
    "A40 Mensuration Cylinder": "Surface area and volume of cylinders.",
    "A42 MENSURATION CONE": "Curved surface, total surface and volume of cones.",
    "A43 MENSURATION SPHERE": "Surface area and volume of spheres and hemispheres.",
    "A45 Kinematics Simple": "Speed, distance, time and acceleration in a straight line.",
    "A48 Kinematics Graph": "Gradients and areas under distance–time and speed–time graphs.",
    "A49 NUMBER SEQUENCES WITH TABLES": "nth terms and patterns presented in tables.",
    "A5 Matrices With Transformation": "Using matrices to describe and combine transformations.",
    "A50 Number Sequences with Equations": "Sequences defined by a formula or a recurrence.",
    "A52 GRAPHICAL SOLUTIONS WITH MENSURATION": "Curves meeting shapes: solving by graph in a mensuration setting.",
    "A55 Quadratic Equation Solving And Algebra": "Factorising, the formula, completing the square and algebraic fractions.",
    "A56 Sets Shading Venn Diagrams": "Set notation and shading regions on Venn diagrams.",
    "A57 Sets Scenario Based": "Venn diagrams drawn from a written situation.",
    "A58 Sets Listing": "Listing elements, subsets and set operations.",
    "A59 Probability With Tree Diagram": "Tree diagrams with and without replacement.",
    "A60 Probability Without Tree Diagram": "Probability from tables, grids and descriptions.",
    "A61 TRANSFORMATION SIMPLE": "Translation, reflection, rotation and enlargement.",
    "A62 Transformation Advanced": "Combined transformations and invariant points.",
    "A65 Vectors Advanced": "Vector proofs, ratios and collinearity.",
    "A66 VECTORS POSITION VECTOR": "Position vectors and points that divide a line.",
    "A67 Symmetry": "Lines and order of rotational symmetry.",
    "A68 POLYGONS": "Interior and exterior angles of polygons.",
    "A69 SIMILAR TRIANGLES": "Scale factors, similar triangles and areas.",
    "A70 CONGRUENT TRIANGLES": "The congruence tests and formal proofs.",
    "A73 Linear Problem Solving": "Forming and solving linear equations from a situation.",
    "A74 TRIG WITH RIGHT ANGLE TRIANGLES": "SOHCAHTOA, angles of elevation and depression.",
    "A75 MENSURATION WITH CONE AND SPHERE": "Composite solids built from cones and spheres.",
    "A76 GRAPHICAL SOLUTIONS WITH FUNCTIONS": "Solving equations by drawing a suitable line on a curve.",
    "A77 Mensuration With Pyramid": "Volume and surface area of pyramids and frustums.",
    "A78 Histogram and Cumulative Frequency": "Histograms and cumulative frequency together.",
    "A79 PATTERNS": "Spotting and continuing a pattern.",
    "A8 Standard Form Scenario Based": "Standard form used in real contexts.",
    "A80 PATTERNS AND SEQUENCES": "Rules for sequences and the nth term.",
}


def slug_of(name):
    return "p2-" + render.slugify(name)


def block_crops(doc, blk):
    """Page images covering a scheme block, one per page it spans."""
    if blk is None or "rows" not in blk:
        return []
    per_page = {}
    for pi, r in blk["rows"]:
        per_page[pi] = max(per_page.get(pi, 0.0), r["y"])
    segs = []
    pi0 = blk["pi"]
    end = blk.get("end")
    last = end[0] if end else pi0
    for pi in range(pi0, last + 1):
        page = doc[pi]
        top = max(blk["y"] - 8, 12) if pi == pi0 else 12
        bottom = per_page.get(pi, 0.0) + 26
        if bottom <= top:
            bottom = page.rect.height - 24
        if end and pi == last:
            bottom = min(bottom, end[1] - 14)
        bottom = min(bottom, page.rect.height - 24)
        if bottom - top > 20:
            segs.append(
                render.crop(page, pymupdf.Rect(16, top, page.rect.width - 16, bottom))
            )
    return segs


def tidy(rows):
    """Attach orphan scheme rows to the part they belong to.

    The printed tables often put the part label on one baseline and its answer
    a few points lower, and the mark code on a line of its own.  Merging those
    keeps one row per part, which is how the app presents a scheme.
    """
    out = []
    for r in rows:
        if r.get("image") or r.get("glyph"):
            out.append(dict(r))
            continue
        if (
            out
            and not out[-1].get("image")
            and not out[-1].get("glyph")
            and not out[-1]["answer"]
            and r["answer"]
        ):
            prev = out[-1]
            prev["answer"] = r["answer"]
            prev["notes"] = (prev["notes"] + " " + r["notes"]).strip()
            prev["marks"] = (prev["marks"] or 0) + (r["marks"] or 0) or None
            continue
        if (
            out
            and not out[-1].get("image")
            and not out[-1].get("glyph")
            and r["part"] is None
            and not r["answer"]
        ):
            prev = out[-1]
            prev["marks"] = (prev["marks"] or 0) + (r["marks"] or 0) or None
            prev["notes"] = (prev["notes"] + " " + r["notes"]).strip()
            continue
        out.append(dict(r))
    return out


def build(name):
    folder = os.path.join(BASE, name)
    qp, ms = pair(folder)
    dq = pymupdf.open(os.path.join(folder, qp))
    dm = pymupdf.open(os.path.join(folder, ms))
    qs = qp_questions(dq, name)
    blocks = ms_blocks(
        name, dm, len(qs), printed=name in MS_BY_PRINTED
    )
    order = [
        k for k in sorted(blocks) if k not in MS_SKIP.get(name, set())
    ]
    render.X0, render.X1 = 26.0, 570.0
    for i, q in enumerate(qs):
        blk = blocks.get(order[i]) if i < len(order) else None
        if blk is not None and "img" in blk:
            q["answers"] = [
                {"part": None, "answer": "", "notes": "", "marks": None, "image": blk["img"]}
            ]
            continue
        if blk is not None and "rows" in blk:
            forced = BLOCK_CROP.get(name)
            if forced and int(q["n"]) in forced:
                page = dm[blk["pi"]]
                y0 = max(blk["y"] - 8, 10)
                y1 = page.rect.height - 24
                if blk["end"] and blk["end"][0] == blk["pi"]:
                    y1 = min(y1, blk["end"][1] - 8)
                if y1 - y0 > 24:
                    q["answers"] = [{
                        "part": None, "answer": "", "notes": "", "marks": None,
                        "image": render.crop(page, pymupdf.Rect(16, y0, page.rect.width - 16, y1)),
                    }]
                    continue
            has_pua = any(
                PUA_RE.search(render.clean(s["t"]))
                for pi, r in blk["rows"] for s in r["items"]
            )
            if has_pua:
                # matrices and vector formulae: show the printed scheme block
                segs = block_crops(dm, blk)
                if segs:
                    q["answers"] = [
                        {"part": None, "answer": "", "notes": "", "marks": None, "image": seg}
                        for seg in segs
                    ]
                    continue
            rr = parse7.parse_block7(blk, dm, q.get("marks"))
            useful = [
                r for r in rr
                if (r["answer"] and re.search(r"[A-Za-z0-9]", r["answer"]))
                or (r["notes"] and re.search(r"[A-Za-z]", r["notes"]))
                or r["marks"]
                or r.get("image")
            ]
            q["answers"] = tidy(useful)
            for r in q["answers"]:
                r.pop("glyph", None)
            if q["answers"]:
                # a parsed scheme whose marks do not add up to the printed sheet
                # is not trusted: show the exact printed block instead
                total = sum(r.get("marks") or 0 for r in q["answers"])
                if q["marks"] > 0 and total != q["marks"]:
                    segs = block_crops(dm, blk)
                    if segs:
                        q["answers"] = [
                            {"part": None, "answer": "", "notes": "", "marks": None, "image": seg}
                            for seg in segs
                        ]
                continue
            # the text layer held nothing usable: crop the printed block instead
            page = dm[blk["pi"]]
            y0 = max(blk["y"] - 8, 10)
            y1 = page.rect.height - 24
            if blk["end"] and blk["end"][0] == blk["pi"]:
                y1 = min(y1, blk["end"][1] - 8)
            if y1 - y0 > 24:
                img = render.crop(page, pymupdf.Rect(16, y0, page.rect.width - 16, y1))
            else:
                img = None
        else:
            img = None
        if img:
            q["answers"] = [
                {"part": None, "answer": "", "notes": "", "marks": None, "image": img}
            ]
        else:
            q["answers"] = [
                {
                    "part": None,
                    "answer": "No scheme block in the archive for this question.",
                    "notes": "The compiled mark scheme bundled with this topic "
                    "does not cover this question, so nothing is printed here.",
                    "marks": None,
                }
            ]
    return {
        "slug": slug_of(name),
        "folder": name,
        "title": TITLES.get(name, name),
        "blurb": BLURBS.get(name, ""),
        "paper": 2,
        "questions": qs,
    }


def main(only=None):
    os.makedirs(OUT, exist_ok=True)
    names = [n for n in sorted(os.listdir(BASE)) if os.path.isdir(os.path.join(BASE, n))]
    if only:
        names = [n for n in names if slug_of(n) in only or n in only or render.slugify(n) in only]
    total_q = total_scheme = total_img = 0
    for name in names:
        data = build(name)
        path = os.path.join(OUT, data["slug"] + ".json")
        with open(path, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False)
        qs = data["questions"]
        have = sum(1 for q in qs if q["answers"])
        imgs = sum(
            1 for q in qs if any(a.get("image") for a in q["answers"])
        )
        total_q += len(qs)
        total_scheme += have
        total_img += imgs
        print(
            "%-40s q%-4d scheme %2d/%2d  scans %d  %7.1f KB"
            % (name[:40], len(qs), have, len(qs), imgs, os.path.getsize(path) / 1024)
        )
    print("total %d questions, %d with a scheme, %d scanned" % (total_q, total_scheme, total_img))


def probe():
    total_q = 0
    bad = 0
    for name in sorted(os.listdir(BASE)):
        folder = os.path.join(BASE, name)
        if not os.path.isdir(folder):
            continue
        qp, ms = pair(folder)
        if not qp or not ms:
            print("!!", name, qp, ms)
            continue
        dq = pymupdf.open(os.path.join(folder, qp))
        dm = pymupdf.open(os.path.join(folder, ms))
        qs = qp_questions(dq, name)
        qnums = [q["n"] for q in qs]
        blocks = ms_blocks(name, dm, len(qnums))
        total_q += len(qnums)
        missing = [k for k in range(1, len(qnums) + 1) if k not in blocks]
        flag = "" if not missing else "  <<<"
        if missing:
            bad += 1
        print(
            "%-40s q%-3d blocks %2d%s"
            % (name[:40], len(qnums), len(blocks), flag)
        )
        if missing:
            print("    missing:", missing)
    print("total questions", total_q, "chapters with gaps", bad)


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "probe":
        probe()
    else:
        main(sys.argv[1:] or None)

