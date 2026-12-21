"""Vector question sheets.

Each question in the Cambridge booklets is compiled into one or more SVG
"cuts" taken straight from the PDF page geometry: every glyph keeps its exact
position and size, every figure keeps its exact vector paths.  The result is a
crisp, theme-able, selectable question sheet with no OCR guesswork.

Output: data/raw-bank/<slug>.json
"""

import json
import os
import re
import sys

import pymupdf

HERE = os.path.dirname(os.path.abspath(__file__))

# The archive and output directory can be overridden.
BASE = os.environ.get("NUMERIS_P1_SOURCE", r"C:\Users\DELL\Desktop\Olevel\Olevel Math\Topicals\WORKSHEETS-20260619T144833Z-3-001\WORKSHEETS\O level P1")
OUT = os.environ.get(
    "NUMERIS_P1_OUT", os.path.normpath(os.path.join(HERE, "..", "data", "raw-bank"))
)

# Cambria Math keeps its matrix and vector brackets in the private use area,
# so the text layer hands back glyphs that no web font can draw
PUA_RE = re.compile("[\ue000-\uf8ff]")

LEFT_COL = 74.0
MIN_Q_SIZE = 10.0
X0, X1 = 26.0, 570.0


def clean(t):
    t = (
        t.replace("\x11", ".")
        .replace("\u00a0", " ")
        .replace("\u2212", "\u2013")
    )
    return "".join(ch for ch in t if ord(ch) >= 32 or ch in "\t")


def words(page):
    """Scheme text as word tokens, split on spaces and glyph gaps.

    Compiled mark-scheme tables are pasted together from several sources, so
    one PDF text span often holds two columns glued together ('2 M1',
    'M1 for 120 seen').  Character boxes let us cut a span back into words
    with accurate x positions.
    """
    out = []
    rd = page.get_text("rawdict")
    for block in rd["blocks"]:
        if block["type"] != 0:
            continue
        for line in block["lines"]:
            for span in line["spans"]:
                chars = span.get("chars") or []
                cur = []

                def flush():
                    if not cur:
                        return
                    txt = "".join(c["c"] for c in cur)
                    if txt.strip():
                        out.append(
                            {
                                "t": txt,
                                "x": cur[0]["origin"][0],
                                "y": cur[0]["origin"][1],
                                "size": span["size"],
                                "font": span["font"],
                                "bbox": (
                                    min(c["bbox"][0] for c in cur),
                                    min(c["bbox"][1] for c in cur),
                                    max(c["bbox"][2] for c in cur),
                                    max(c["bbox"][3] for c in cur),
                                ),
                            }
                        )
                    cur.clear()

                prev = None
                for ch in chars:
                    if ch["c"].isspace():
                        flush()
                        prev = None
                        continue
                    if prev is not None:
                        gap = ch["origin"][0] - prev["bbox"][2]
                        if gap > 1.5:
                            flush()
                    cur.append(ch)
                    prev = ch
                flush()
    return out


def scheme_spans(page):
    """Noise-filtered word tokens for mark-scheme pages."""
    import render2

    return [s for s in words(page) if not render2.is_noise(s)]


def esc(t):
    return t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def spans(page):
    out = []
    for block in page.get_text("dict")["blocks"]:
        if block["type"] != 0:
            continue
        for line in block["lines"]:
            for s in line["spans"]:
                t = s["text"]
                if not t.strip():
                    continue
                out.append(
                    {
                        "t": t,
                        "x": s["origin"][0],
                        "y": s["origin"][1],
                        "size": s["size"],
                        "font": s["font"],
                        "bbox": s["bbox"],
                    }
                )
    return out


def path_of(dr):
    d = []
    for item in dr["items"]:
        k = item[0]
        if k == "l":
            p, q = item[1], item[2]
            d.append("M%.2f %.2fL%.2f %.2f" % (p.x, p.y, q.x, q.y))
        elif k == "re":
            r = item[1]
            d.append("M%.2f %.2fH%.2fV%.2fH%.2fZ" % (r.x0, r.y0, r.x1, r.y1, r.x0))
        elif k == "qu":
            q = item[1]
            d.append(
                "M%.2f %.2fL%.2f %.2fL%.2f %.2fL%.2f %.2fZ"
                % (q.ul.x, q.ul.y, q.ur.x, q.ur.y, q.lr.x, q.lr.y, q.ll.x, q.ll.y)
            )
        elif k == "c":
            p1, p2, p3, p4 = item[1], item[2], item[3], item[4]
            d.append(
                "M%.2f %.2fC%.2f %.2f %.2f %.2f %.2f %.2f"
                % (p1.x, p1.y, p2.x, p2.y, p3.x, p3.y, p4.x, p4.y)
            )
    return "".join(d)


def path_attrs(dr):
    fill = dr.get("fill")
    stroke = dr.get("color")
    attrs = []
    if fill is None:
        attrs.append('fill="none"')
    else:
        r, g, b = fill
        if r > 0.95 and g > 0.95 and b > 0.95:
            attrs.append('fill="#fff"')
        elif r < 0.45 and g < 0.45 and b < 0.45:
            attrs.append('fill="currentColor"')
        else:
            attrs.append('fill="rgba(%d,%d,%d,0.55)"' % (r * 255, g * 255, b * 255))
    if stroke is not None and dr.get("type") in ("s", "fs", "f"):
        attrs.append('stroke="currentColor" stroke-width="%.2f"' % max(dr.get("width") or 1.0, 0.6))
        if dr.get("dashes") and str(dr["dashes"]) not in ("[] 0", "", "None"):
            attrs.append('stroke-dasharray="2.5 2.5"')
    else:
        attrs.append('stroke="none"')
    return " ".join(attrs)


def band_svg(page, y0, y1, drawings, texts, images):
    h = max(y1 - y0, 4)
    w = X1 - X0
    out = []
    out.append(
        '<svg viewBox="%.1f %.1f %.1f %.1f" xmlns="http://www.w3.org/2000/svg" '
        'font-family="Times New Roman, Nimbus Roman, Georgia, serif" '
        'overflow="hidden">' % (X0, y0, w, h)
    )
    out.append('<g>')

    for dr in drawings:
        d = path_of(dr)
        if not d:
            continue
        out.append('<path d="%s" %s/>' % (d, path_attrs(dr)))

    for info in images:
        r = pymupdf.Rect(info["bbox"])
        out.append(
            '<image x="%.1f" y="%.1f" width="%.1f" height="%.1f" href="data:image/png;base64,%s"/>'
            % (r.x0, r.y0, r.width, r.height, info["b64"])
        )

    for s in texts:
        # MathType and Pi fonts carry symbols the PDF text layer cannot spell;
        # keep their printed shape by clipping the glyphs from the page.
        if not plain_font(s["font"]) or any(
            ord(c) < 32 and c not in "\t\x11" for c in s["t"]
        ):
            box = pymupdf.Rect(s["bbox"]) + (-0.6, -0.6, 0.6, 0.6)
            if box.width > 0.5 and box.height > 0.5:
                out.append(
                    '<image x="%.1f" y="%.1f" width="%.1f" height="%.1f" href="%s"/>'
                    % (box.x0, box.y0, box.width, box.height, glyph_png(page, box))
                )
            continue
        t = clean(s["t"])
        if not t.strip():
            continue
        weight = "bold" if "Bold" in s["font"] or "bold" in s["font"] else "normal"
        italic = "italic" if "Italic" in s["font"] or "italic" in s["font"] else "normal"
        out.append(
            '<text x="%.2f" y="%.2f" font-size="%.2f" font-weight="%s" font-style="%s" '
            'fill="currentColor" xml:space="preserve">%s</text>'
            % (s["x"], s["y"], s["size"], weight, italic, esc(t))
        )
    out.append("</g></svg>")
    return "".join(out)


def plain_font(font):
    return font.startswith(("Times", "Arial", "Helvetica", "Minion"))


def glyph_png(page, rect):
    import base64

    pix = page.get_pixmap(clip=rect, dpi=300)
    return "data:image/png;base64," + base64.b64encode(pix.tobytes("png")).decode()


def page_images(page):
    out = []
    for info in page.get_image_info(xrefs=True):
        try:
            xref = info["xref"]
            if not xref:
                continue
            pix = pymupdf.Pixmap(page.parent, xref)
            if pix.n - pix.alpha >= 4:
                pix = pymupdf.Pixmap(pymupdf.csRGB, pix)
            out.append({"bbox": info["bbox"], "b64": pix.tobytes("png").hex()})
        except Exception:
            continue
    import base64

    for item in out:
        item["b64"] = base64.b64encode(bytes.fromhex(item["b64"])).decode()
    return out


def question_starts(pages, name=None):
    """Find where each question begins, in page order.

    A question number is a small number set in the left margin, either in a
    bold face (most booklets) or in the Minion face the newer booklets use.  A
    regular-face number only counts when a line of question text follows it on
    the same baseline, which keeps axis labels and table cells out.
    """
    cands = []
    for p in pages:
        for s in p["spans"]:
            t = s["t"].strip()
            if s["size"] < MIN_Q_SIZE or s["x"] > 112:
                continue
            if not re.match(r"^\d{1,2}", t):
                continue
            face = s["font"].lower()
            strong = "bold" in face or "minion" in face
            if not strong:
                if s["x"] > 92:
                    continue
                letters = 0
                for o in p["spans"]:
                    if o is s or abs(o["y"] - s["y"]) > 2.2:
                        continue
                    if s["x"] + 2 < o["x"] < s["x"] + 90:
                        letters += len(re.findall(r"[A-Za-z]", o["t"]))
                if letters < 14:
                    continue
            cands.append({"pi": p["pi"], "y": s["y"], "x": s["x"]})

    # two-digit numbers are sometimes split into two one-digit spans
    cands.sort(key=lambda c: (c["pi"], c["y"], c["x"]))
    merged = []
    for c in cands:
        prev = merged[-1] if merged else None
        if (
            prev
            and prev["pi"] == c["pi"]
            and abs(prev["y"] - c["y"]) < 1.2
            and 0 <= c["x"] - prev["x"] < 14
            and not prev.get("joined")
        ):
            prev["joined"] = True
            prev["x"] = c["x"]
        else:
            merged.append(dict(c))

    # a correction sticker often repeats the number on top of the question text
    deduped = []
    for c in merged:
        if any(
            d["pi"] == c["pi"]
            and abs(d["y"] - c["y"]) < 16
            and abs(d["x"] - c["x"]) < 70
            for d in deduped
        ):
            continue
        deduped.append(c)
    merged = deduped

    for pi, y in EXTRA_STARTS.get(name, []):
        if not any(m["pi"] == pi and abs(m["y"] - y) < 18 for m in merged):
            merged.append({"pi": pi, "y": y, "x": 0})
    merged.sort(key=lambda c: (c["pi"], c["y"]))
    return merged


EXTRA_STARTS = {
    # questions whose printed number is missing from the booklet
    "Kinematics": [(4, 45)],
    # printed in plain Times with no wording beside it
    "Trigonometry": [(9, 64)],
}


def questions_of(doc, name=None):
    pages = []
    for pi in range(1, doc.page_count):
        page = doc[pi]
        pages.append(
            {
                "pi": pi,
                "h": page.rect.height,
                "spans": [
                    s
                    for s in spans(page)
                    if not (s["y"] < 42 and s["x"] > 250 and s["size"] < 9)
                ],
                "drawings": page.get_drawings(),
                "images": page_images(page),
            }
        )

    starts = question_starts(pages, name)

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
            y0 = y - 18 if p["pi"] == pi else 24
            y1 = nxt[1] - 18 if (nxt and p["pi"] == nxt[0]) else p["h"] - 34
            if y1 - y0 < 12:
                continue
            texts = [s for s in p["spans"] if y0 - 3 <= s["y"] < y1]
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
            # a lone page rule clipped to a thin band is furniture, not content
            if (
                not texts
                and not imgs
                and draws
                and all(
                    dr["rect"].height > 3 * (y1 - y0) for dr in draws
                )
            ):
                continue
            # a continuation page often carries nothing but its page number
            if (
                not imgs
                and not any(
                    dr["rect"].height >= 24 or dr["rect"].width < 300
                    for dr in draws
                )
                and all(
                    re.fullmatch(r"\d{1,3}", clean(s["t"]).strip() or "x")
                    for s in texts
                )
            ):
                continue
            # trim the trailing white space of the last cut on a page
            bottom = max(
                [s["y"] + 4 for s in texts]
                + [dr["rect"].y1 for dr in draws]
                + [pymupdf.Rect(im["bbox"]).y1 for im in imgs]
                + [y0 + 40]
            )
            y1 = min(y1, bottom + 10)
            segs.append(band_svg(doc[p["pi"]], y0, y1, draws, texts, imgs))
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
        qs.append({"n": str(i + 1), "marks": marks, "svg": segs, "text": preview(pages, pi, y, nxt)})
    return qs


def preview(pages, pi, y, nxt):
    """First legible line of the question, used in the chapter contents list."""
    spans = []
    for p in pages:
        if p["pi"] < pi or (nxt and p["pi"] > nxt[0]):
            continue
        for s in p["spans"]:
            if (p["pi"], s["y"]) < (pi, y - 6):
                continue
            if nxt and p["pi"] == nxt[0] and s["y"] >= nxt[1] - 4:
                continue
            if s["size"] < 9.2 or s["x"] < 62:
                continue
            spans.append(s)

    lines = []
    for s in sorted(spans, key=lambda s: (s["y"], s["x"])):
        if lines and abs(lines[-1]["y"] - s["y"]) <= 2.6:
            lines[-1]["items"].append(s)
        else:
            lines.append({"y": s["y"], "items": [s]})

    texts = []
    for line in lines:
        parts = []
        for s in sorted(line["items"], key=lambda s: s["x"]):
            parts.append(clean(s["t"]).strip())
        text = re.sub(r"\s{2,}", " ", " ".join(p for p in parts if p)).strip()
        text = text.replace(" .", ".").replace(" ,", ",")
        text = re.sub(r"^\d{1,2}\s+", "", text).strip()
        texts.append(text)

    def sentence(i):
        """The line at i, carried on through a line the paper wrapped."""
        text = texts[i]
        j = i + 1
        while (
            j < len(texts)
            and len(text) < 150
            and not re.search(r"[.!?;:)]$", text)
            and not re.match(r"^[(\d]", texts[j])
            and texts[j]
        ):
            text += " " + texts[j]
            j += 1
        return text

    for i, text in enumerate(texts):
        if len(text) < 18 or text.startswith("Answer"):
            continue
        if len(re.findall(r"[A-Za-z]", text)) < 12:
            continue
        full = sentence(i)
        out = full[:160]
        if len(full) > 160 or not re.search(r"[.!?)]$", out):
            out += "…"
        return out

    # nothing sentence-shaped: fall back to the longest legible line
    usable = [t for t in texts if len(re.findall(r"[A-Za-z]", t)) >= 6]
    if usable:
        return max(usable, key=len)[:160]
    return ""



# --------------------------------------------------------------------------
# mark scheme
# --------------------------------------------------------------------------

def scheme_of(path):
    """Mark-scheme rows, in the order the scheme prints them.

    Returns a list of questions, each a list of part rows.  The scheme renumbers
    questions sequentially even when the question booklet keeps the original
    past-paper numbers, so position is the reliable key, not the printed digit.
    """
    doc = pymupdf.open(path)
    blocks = []
    metas = []
    cur = None
    last_num = None
    for pi in range(1, doc.page_count):
        page = doc[pi]
        items = spans(page)
        images = [pymupdf.Rect(i["bbox"]) for i in page.get_image_info()]
        groups = []
        for s in sorted(items, key=lambda s: (s["y"], s["x"])):
            for g in groups:
                if abs(g["y"] - s["y"]) <= 3.4:
                    g["items"].append(s)
                    break
            else:
                groups.append({"y": s["y"], "items": [s]})
        groups.sort(key=lambda g: g["y"])

        for g in groups:
            row = sorted(g["items"], key=lambda s: s["x"])
            text = re.sub(r"\s{2,}", " ", " ".join(clean(i["t"]).strip() for i in row)).strip()
            if not text or re.fullmatch(r"[_\-– ]+", text) or text.startswith("O LEVEL"):
                continue

            # the number column, including numbers the PDF splits in two
            skip = set()
            num = None
            if row:
                left = clean(row[0]["t"]).strip()
                m = re.match(r"^(\d{1,2})(?![0-9])", left)
                if m and row[0]["x"] < 76:
                    num = int(m.group(1))
                    skip.add(0)
                    if (
                        len(left) == 1
                        and len(row) > 1
                        and re.fullmatch(r"\d", clean(row[1]["t"]).strip())
                        and 0 <= row[1]["x"] - row[0]["x"] < 15
                        and abs(row[1]["size"] - row[0]["size"]) < 2.2
                    ):
                        num = int(left + clean(row[1]["t"]).strip())
                        skip.add(1)
            if (
                num is not None
                and row[0]["x"] < 76
                and row[0]["size"] >= 10
                and (last_num is None or num == last_num + 1 or len(row) > len(skip))
                and num != last_num
            ):
                cur = []
                blocks.append(cur)
                metas.append({"pi": pi, "y": g["y"], "ys": []})
                last_num = num
            if cur is None:
                continue

            part = None
            for i in row:
                pm = re.match(r"^\(([a-z])\)", clean(i["t"]).strip())
                if pm and i["x"] < 118:
                    part = "(" + pm.group(1) + ")"
                    break

            ans, notes, mk = [], [], None
            prev_right = -1.0
            for idx, i in enumerate(row):
                t = clean(i["t"]).strip()
                if idx in skip:
                    prev_right = max(prev_right, i["bbox"][2])
                    continue
                if (
                    re.fullmatch(r"\d{1,2}", t)
                    and i["x"] > 240
                    and i["x"] - prev_right >= 35
                ):
                    mk = int(t)
                    prev_right = max(prev_right, i["bbox"][2])
                    continue
                if re.fullmatch(r"\(\w\)", t) and i["x"] < 118:
                    prev_right = max(prev_right, i["bbox"][2])
                    continue
                if i["x"] >= 310:
                    notes.append(t)
                else:
                    ans.append(re.sub(r"^\(\w\)\s*", "", t))
                prev_right = max(prev_right, i["bbox"][2])
            answer = re.sub(r"\s{2,}", " ", " ".join(a for a in ans if a)).strip()
            entry = {
                "part": part,
                "answer": answer,
                "notes": re.sub(r"\s{2,}", " ", " ".join(notes)).strip(),
                "marks": mk,
            }
            if PUA_RE.search(answer) or PUA_RE.search(entry["notes"]):
                # a formula the text layer only holds as private-use glyphs;
                # the whole block is shown as a picture instead of tofu boxes
                entry["answer"] = ""
                entry["notes"] = ""
                entry["glyph"] = True
            for b in images:
                # formula glyphs inside the scheme text are pasted in as tiny
                # images; only a real diagram is worth showing on its own
                if (
                    abs((b.y0 + b.y1) / 2 - g["y"]) < 30
                    and b.x0 > 55
                    and b.width >= 80
                    and b.height >= 30
                ):
                    entry["image"] = crop(page, b)
            metas[-1]["ys"].append((pi, g["y"]))
            cur.append(entry)

    out = []
    for i, rows in enumerate(blocks):
        if not rows:
            continue
        meta = metas[i]
        nxt = metas[i + 1] if i + 1 < len(metas) else None
        out.append(
            {
                "rows": rows,
                "pi": meta["pi"],
                "y": meta["y"],
                "end": (nxt["pi"], nxt["y"]) if nxt else None,
                "ys": meta["ys"],
            }
        )
    return out


def crop(page, rect):
    import base64

    pix = page.get_pixmap(clip=rect, dpi=160)
    return "data:image/png;base64," + base64.b64encode(pix.tobytes("png")).decode()


TITLES = {
    "Arithmatics": "Arithmetic",
    "Circule": "Circle theorems",
    "Congruent": "Congruence",
    "Coordinate Geometery": "Coordinate geometry",
    "Function": "Functions",
    "Graphical Solution": "Graphical solutions",
    "Graphs of Functions": "Graphs of functions",
    "HCF LCM": "HCF and LCM",
    "Kinematics": "Kinematics",
    "Limits of Accuracy": "Limits of accuracy",
    "Locus": "Loci and constructions",
    "Mensuration": "Mensuration",
    "Number Sequences": "Number sequences",
    "Probablity": "Probability",
    "Proportional": "Proportion",
    "Quadratic Equation": "Quadratic equations",
    "Ratios": "Ratio",
    "Sets": "Sets",
    "Shading Inequalities": "Inequalities and regions",
    "Similarity": "Similarity",
    "Simultaneous Equation": "Simultaneous equations",
    "Standard Form": "Standard form",
    "Transformation": "Transformations",
}


SLUG_FIX = {
    "arithmatics": "arithmetic",
    "circule": "circle-theorems",
    "probablity": "probability",
    "coordinate-geometery": "coordinate-geometry",
}


def slugify(name):
    slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
    return SLUG_FIX.get(slug, slug)


def block_crops(doc, blk):
    """Page images covering a scheme block, one per page it spans.

    The block ends at its own last row, not at the next question's table, so
    the picture never carries a slice of the following scheme.
    """
    per_page = {}
    for pi, y in blk.get("ys") or []:
        per_page[pi] = max(per_page.get(pi, 0.0), y)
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
                crop(page, pymupdf.Rect(16, top, page.rect.width - 16, bottom))
            )
    return segs


def scheme_png(page, top, bottom):
    """Grayscale PNG of one printed scheme block, trimmed to its rows."""
    import base64

    x1 = min(page.rect.width - 16, 575.0)
    box = pymupdf.Rect(44.0, top, x1, bottom)
    pix = page.get_pixmap(clip=box, dpi=120, colorspace=pymupdf.csGRAY)
    return "data:image/png;base64," + base64.b64encode(pix.tobytes("png")).decode()


def scheme_crops(doc, blk):
    """One exact crop per page of a printed scheme block.

    Paper 1 schemes are MathType tables where fractions, powers and symbols sit
    on stacked baselines.  The printed block is copied as an image so the key
    is exactly what the archive prints, with no transcription loss.
    """
    per_page = {}
    for pi, y in blk.get("ys") or []:
        per_page[pi] = max(per_page.get(pi, 0.0), y)
    segs = []
    pi0 = blk["pi"]
    end = blk.get("end")
    last = end[0] if end else pi0
    for pi in range(pi0, last + 1):
        page = doc[pi]
        top = max(blk["y"] - 12, 12) if pi == pi0 else 12
        bottom = per_page.get(pi, 0.0) + 14
        if end and pi == last:
            bottom = min(bottom, end[1] - 8)
        bottom = min(bottom, page.rect.height - 24)
        if bottom - top > 16:
            segs.append(scheme_png(page, top, bottom))
    return segs


def tidy(rows):
    """Drop the blank lines a stacked formula leaves behind.

    Fractions and matrices are printed over several baselines, so the scheme
    reader gets rows that carry nothing once the answer is joined.  A lone part
    label is handed to the next row so the part key is not lost.
    """
    out = []
    pending = None
    for r in rows:
        empty = (
            not r["answer"]
            and not r["notes"]
            and r["marks"] is None
            and not r.get("image")
        )
        if empty:
            if r["part"] and not pending:
                pending = r["part"]
            continue
        r = dict(r)
        if pending:
            if not r["part"]:
                r["part"] = pending
            pending = None
        out.append(r)
    return out


def build(name):
    doc = pymupdf.open(os.path.join(BASE, name, "Question_s.pdf"))
    scheme = scheme_of(os.path.join(BASE, name, "Mark Scheme.pdf"))
    qs = questions_of(doc, name)
    mdoc = pymupdf.open(os.path.join(BASE, name, "Mark Scheme.pdf"))
    for i, q in enumerate(qs):
        blk = scheme[i] if i < len(scheme) else None
        answers = blk["rows"] if blk else []
        total = sum(a["marks"] or 0 for a in answers)
        if q["marks"] == 0 and not total:
            # a few schemes print the part marks in the notes column as '2 *'
            total = sum(
                int(m.group(1))
                for a in answers
                for field in (a.get("notes") or "", a.get("answer") or "")
                for m in [re.match(r"^(\d{1,2})\s*\*(?:\s|$)", field.strip())]
                if m
            )
        if q["marks"] == 0 and total:
            q["marks"] = total
        segs = scheme_crops(mdoc, blk) if blk else []
        q["answers"] = [
            {
                "part": None,
                "answer": "",
                "notes": "",
                "marks": None,
                "image": seg,
            }
            for seg in segs
        ]
    return {"slug": slugify(name), "folder": name, "title": TITLES.get(name, name), "questions": qs}


def main(only=None):
    os.makedirs(OUT, exist_ok=True)
    names = [n for n in sorted(os.listdir(BASE)) if os.path.isdir(os.path.join(BASE, n))]
    if only:
        names = [n for n in names if slugify(n) in only or n in only]
    for name in names:
        data = build(name)
        path = os.path.join(OUT, data["slug"] + ".json")
        with open(path, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False)
        qs = data["questions"]
        have = sum(1 for q in qs if q["answers"])
        print(
            "%-24s q%-4d marks%-4d scheme %d/%d  %6.1f KB"
            % (name, len(qs), sum(q["marks"] for q in qs), have, len(qs), os.path.getsize(path) / 1024)
        )


if __name__ == "__main__":
    main(sys.argv[1:] or None)
