"""Group the raw topic chapters into broad chapters for the site.

The raw compilers write one chapter per source topic:

    scripts/render.py   -> data/raw-bank/
    scripts/render2.py  -> data/raw-bank-p2/

This script reads those raw chapters, puts related topics together into the
broad chapters shown in the app, and writes:

    data/bank/
    data/bank-p2/

Supplemental topics live in data/extra-bank/ and data/extra-bank-p2/. Each
extra file has a questions list and an explanations map keyed 1..N. Extra
sources start with "extra-" and are listed after the raw sources in a group.
This script appends them to the group and copies their explanations after the
existing ones, so a raw rebuild keeps them.

The question sheets, marks and mark schemes are copied unchanged. Questions
are renumbered 1..N inside each grouped chapter. Explanations stay in
data/explanations/<grouped-slug>.json and are matched by that new order.

Run it after the raw compilers, then run scripts/export_answers.py:

    python scripts/regroup_bank.py
    python scripts/export_answers.py

Raw paths can be overridden with NUMERIS_P1_RAW, NUMERIS_P2_RAW,
NUMERIS_P1_OUT and NUMERIS_P2_OUT.
"""

import base64
import hashlib
import io
import json
import os
import re

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.normpath(os.path.join(HERE, ".."))
P1_RAW = os.environ.get("NUMERIS_P1_RAW", os.path.join(REPO, "data", "raw-bank"))
P2_RAW = os.environ.get("NUMERIS_P2_RAW", os.path.join(REPO, "data", "raw-bank-p2"))
P1_OUT = os.environ.get("NUMERIS_P1_OUT", os.path.join(REPO, "data", "bank"))
P2_OUT = os.environ.get("NUMERIS_P2_OUT", os.path.join(REPO, "data", "bank-p2"))
P1_EXTRA = os.path.join(REPO, "data", "extra-bank")
P2_EXTRA = os.path.join(REPO, "data", "extra-bank-p2")
EXPLANATIONS = os.path.join(REPO, "data", "explanations")

# Old-syllabus raw question hashes that must not come back when the raw banks
# are regrouped: two fuel-gauge questions (reading dials, 1.15) and one boats
# construction (perpendicular construction, 4.2).
REMOVED_QUESTIONS = {
    "71b621002213bf6d84b3947a885234080545ea5d8c59813fc954d5b90d12fcf8",
    "5a5bffce8ae18e70a8b063574b95335f81e28311710cf9eb84d943267048e122",
    "1ecc3c327fc732ad6d4246e6648d272400bd4b30dc1da7a7d808aa1c53e6a83c",
}

# Raw full-sheet images that have the original paper question number printed in
# the top-left corner. The number is painted out during regrouping so raw
# rebuilds keep the clean display. The key is a prefix of sha256(svg).
RASTER_NUMBER_HASHES = {
    "f86cd1038e420378",
    "17b75911f1b2b908",
    "e32cfca720c899da",
    "83780687f76a782d",
    "22ed3ca8f3a901b7",
    "b7e8d3f1fe438149",
    "ff1dc3845d406dd0",
    "a5621d21f9675c12",
    "f36afb6501b56499",
    "eee2bd3559b8b35a",
    "594eb2fd166d66c9",
    "a5f4f31aabe234a6",
    "4180d8b1d59ce235",
    "b793d1d7b4cab1a2",
    "91d8e660d3fd56d9",
    "65638818a157dfea",
    "b49fa29d1e8f2105",
    "20ebbc323730c4c2",
    "fcca0527395d6ccd",
    "b49b3056478881ed",
    "18f6a6dbee27eb5d",
}

# (new slug, title, blurb, source topic slugs in display order)
P1_GROUPS = [
    (
        "number",
        "Number",
        "Arithmetic, fractions, percentages, ratio, proportion, HCF and LCM, time, and everyday number problems.",
        ["arithmetic", "percentages", "ratios", "proportional", "hcf-lcm", "time"],
    ),
    (
        "powers-standard-form-accuracy",
        "Powers, standard form and accuracy",
        "Indices, standard form, significant figures and limits of accuracy.",
        ["indices", "standard-form", "significant-figures", "limits-of-accuracy"],
    ),
    (
        "algebra",
        "Algebra",
        "Expanding and factorising, quadratics, completing the square, simultaneous equations, inequalities, functions, sequences, surds and graphs.",
        [
            "factorisation",
            "surds",
            "quadratic-equation",
            "simultaneous-equation",
            "shading-inequalities",
            "function",
            "number-sequences",
            "graphical-solution",
            "graphs-of-functions",
            "extra-completing-square",
        ],
    ),
    (
        "coordinate-geometry",
        "Coordinate geometry",
        "Gradients, midpoints, lengths and the equation of a straight line.",
        ["coordinate-geometry"],
    ),
    (
        "geometry",
        "Geometry",
        "Circle theorems, congruent shapes, constructions, scale drawings, polygons, similarity and symmetry.",
        ["circle-theorems", "polygons", "similarity", "symmetry", "locus", "congruent"],
    ),
    (
        "trigonometry",
        "Trigonometry",
        "Right-angled triangles, bearings, and the sine and cosine rules.",
        ["trigonometry"],
    ),
    (
        "mensuration",
        "Mensuration",
        "Perimeter, area, nets, surface area and volume of plane and solid figures.",
        ["mensuration", "extra-nets-of-solids"],
    ),
    (
        "transformations-and-vectors",
        "Transformations and vectors",
        "Translation, reflection, rotation, enlargement, combined transformations and vectors.",
        ["transformation", "vectors"],
    ),
    (
        "kinematics",
        "Kinematics",
        "Distance–time and speed–time graphs, acceleration, and travel problems.",
        ["kinematics"],
    ),
    (
        "sets",
        "Sets",
        "Set notation, Venn diagrams, shading regions and counting elements.",
        ["sets"],
    ),
    (
        "probability",
        "Probability",
        "Tree diagrams, combined events and probability with or without replacement.",
        ["probability"],
    ),
    (
        "statistics",
        "Statistics",
        "Tally tables, two-way tables, mean, median, mode, range, histograms and cumulative frequency.",
        ["statistics", "tally-tables", "two-way-tables"],
    ),
]

P2_GROUPS = [
    (
        "p2-number",
        "Number",
        "Everyday arithmetic, limits of accuracy, HCF and LCM, standard form, maps and scale, and exponential growth.",
        [
            "p2-a21-daily-maths",
            "p2-a24-limits-of-accuracy",
            "p2-a25-hcf-lcm",
            "p2-a29-maps-and-scale",
            "p2-a8-standard-form-scenario-based",
            "p2-a81-exponential-growth-and-decay",
        ],
    ),
    (
        "p2-algebra",
        "Algebra",
        "Quadratics, inequalities, functions, sequences, graphs and domain and range.",
        [
            "p2-a55-quadratic-equation-solving-and-algebra",
            "p2-a14-shading-inequalities",
            "p2-a3-functions",
            "p2-a83-domain-and-range",
            "p2-a49-number-sequences-with-tables",
            "p2-a50-number-sequences-with-equations",
            "p2-a79-patterns",
            "p2-a80-patterns-and-sequences",
            "p2-a73-linear-problem-solving",
            "p2-a76-graphical-solutions-with-functions",
            "p2-a52-graphical-solutions-with-mensuration",
        ],
    ),
    (
        "p2-geometry",
        "Geometry",
        "Circle theorems, coordinate geometry, constructions, symmetry, polygons and similar triangles.",
        [
            "p2-a12-circles-hard",
            "p2-a13-co-ordinate-geometry",
            "p2-a23-locus",
            "p2-a67-symmetry",
            "p2-a68-polygons",
            "p2-a69-similar-triangles",
        ],
    ),
    (
        "p2-trigonometry",
        "Trigonometry",
        "Right-angled triangles, bearings, obtuse angles and 3-D problems.",
        [
            "p2-a74-trig-with-right-angle-triangles",
            "p2-a33-trig",
            "p2-a34-trig-with-bearing",
            "p2-a35-trig-with-obtuse-angle",
            "p2-a82-3d-trigonometry",
        ],
    ),
    (
        "p2-mensuration",
        "Mensuration",
        "Area, volume, cylinders, cones, spheres, pyramids and nets.",
        [
            "p2-a39-mensuration-2d-shapes",
            "p2-a40-mensuration-cylinder",
            "p2-a42-mensuration-cone",
            "p2-a43-mensuration-sphere",
            "p2-a75-mensuration-with-cone-and-sphere",
            "p2-a77-mensuration-with-pyramid",
            "extra-nets-of-solids",
        ],
    ),
    (
        "p2-transformations-and-vectors",
        "Transformations and vectors",
        "Transformations and vectors, including position vectors.",
        [
            "p2-a61-transformation-simple",
            "p2-a62-transformation-advanced",
            "p2-a5-matrices-with-transformation",
            "p2-a65-vectors-advanced",
            "p2-a66-vectors-position-vector",
        ],
    ),
    (
        "p2-kinematics",
        "Kinematics",
        "Kinematics from words and graphs.",
        ["p2-a45-kinematics-simple", "p2-a48-kinematics-graph"],
    ),
    (
        "p2-sets",
        "Sets",
        "Venn diagrams, set notation, shading and sets in context.",
        [
            "p2-a58-sets-listing",
            "p2-a56-sets-shading-venn-diagrams",
            "p2-a57-sets-scenario-based",
        ],
    ),
    (
        "p2-probability",
        "Probability",
        "Probability with and without tree diagrams.",
        [
            "p2-a59-probability-with-tree-diagram",
            "p2-a60-probability-without-tree-diagram",
        ],
    ),
    (
        "p2-statistics",
        "Statistics",
        "Mean, median, mode, histograms, pie charts, cumulative frequency, scatter graphs and limits of conclusions.",
        [
            "p2-a26-mean-mode-median",
            "p2-a27-histograms",
            "p2-a28-pie-charts",
            "p2-a30-cumulative-frequency",
            "p2-a78-histogram-and-cumulative-frequency",
            "p2-a32-scatter-plot",
            "extra-statistical-conclusions",
        ],
    ),
]


def load_json(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def question_hash(q):
    h = hashlib.sha256()
    h.update(str(q["marks"]).encode())
    h.update(q.get("text", "").encode())
    for svg in q.get("svg", []):
        h.update(svg.encode())
    h.update(json.dumps(q.get("answers", []), sort_keys=True, ensure_ascii=False).encode())
    return h.hexdigest()


def paint_out_number(im):
    """Paint out the first text group (the old question number) in the top-left."""
    gray = im.convert("L")
    w, h = gray.size
    limit = min(h, 120)
    right = min(w, 160)
    px = gray.load()

    def dark(x):
        return any(px[x, y] < 140 for y in range(limit))

    x1 = next((x for x in range(12, right) if dark(x)), None)
    if x1 is None:
        return im
    x2 = x1
    gap = 0
    while x2 + 1 < right and gap <= 8:
        x2 += 1
        gap = 0 if dark(x2) else gap + 1
    x2 -= gap
    ymax = max(y for x in range(x1, x2 + 1) for y in range(limit) if px[x, y] < 140)
    ImageDraw.Draw(im).rectangle((0, 0, x2 + 3, ymax + 3), fill="white")
    return im


def clean_raster_svg(svg):
    token = hashlib.sha256(svg.encode()).hexdigest()[:16]
    if token not in RASTER_NUMBER_HASHES:
        return svg
    match = re.search(r'(href="data:image/(?:png|jpeg);base64,)([^"]+)(")', svg)
    if not match:
        return svg
    im = Image.open(io.BytesIO(base64.b64decode(match.group(2)))).convert("RGB")
    im = paint_out_number(im)
    buf = io.BytesIO()
    im.save(buf, format="PNG")
    b64 = base64.b64encode(buf.getvalue()).decode()
    return svg[: match.start(2)] + b64 + svg[match.end(2) :]


def clean_text_svg(svg, q_n):
    """Remove the old question number from the first vector sheet."""
    vb = re.search(r'viewBox="([^"]+)"', svg)
    if not vb or "<text" not in svg:
        return svg
    vx, vy = map(float, vb.group(1).split()[:2])
    text_re = re.compile(r"<text([^>]*)>(.*?)</text>", re.S)

    def plain(inner):
        return re.sub(r"<[^>]+>", "", inner).strip()

    out = []
    last = 0
    for match in text_re.finditer(svg):
        attrs, inner = match.group(1), match.group(2)
        txt = plain(inner)
        num = re.match(r"^(\d+)\b", txt) if txt else None
        if not num:
            continue
        x = float(re.search(r'\bx="([\d.\-]+)"', attrs).group(1)) - vx
        y = float(re.search(r'\by="([\d.\-]+)"', attrs).group(1)) - vy
        strip = ("bold" in attrs and x < 95 and y < 45) or (
            "bold" not in attrs
            and num.group(1) == q_n
            and ((x < 70 and y < 22) or (x < 40 and y < 45 and txt.isdigit()))
        )
        if not strip:
            continue
        out.append(svg[last : match.start()])
        new_inner = re.sub(r"^(\s*)\d+\s*", r"\1", inner, count=1)
        if plain(new_inner):
            out.append("<text" + attrs + ">" + new_inner + "</text>")
        last = match.end()
    out.append(svg[last:])
    return "".join(out)


def clean_svg(svg, q_n):
    if "<image" in svg and "<text" not in svg:
        return clean_raster_svg(svg)
    return clean_text_svg(svg, q_n)


def read_raw(raw_dir, label):
    if not os.path.isdir(raw_dir):
        raise SystemExit(
            f"{label} raw bank not found at {raw_dir}. Run the raw compiler first, "
            f"or set {label}_RAW."
        )
    chapters = {}
    for name in sorted(os.listdir(raw_dir)):
        if name.endswith(".json"):
            chapters[name[:-5]] = load_json(os.path.join(raw_dir, name))
    return chapters


def read_extra(extra_dir):
    if not os.path.isdir(extra_dir):
        return {}
    chapters = {}
    for name in sorted(os.listdir(extra_dir)):
        if name.endswith(".json"):
            chapters[name[:-5]] = load_json(os.path.join(extra_dir, name))
    return chapters


def build(raw_dir, extra_dir, out_dir, groups, paper, label):
    raw = read_raw(raw_dir, label)
    extras = read_extra(extra_dir)
    expected = [source for group in groups for source in group[3]]
    overlap = set(raw) & set(extras)
    if overlap:
        raise SystemExit(f"{label}: source chapters appear in both raw and extra banks: {sorted(overlap)}")
    missing_raw = [
        source for source in expected
        if not source.startswith("extra-") and source not in raw
    ]
    missing_extra = [
        source for source in expected
        if source.startswith("extra-") and source not in extras
    ]
    unmapped_raw = [source for source in raw if source not in expected]
    unmapped_extra = [source for source in extras if source not in expected]
    if missing_raw:
        raise SystemExit(f"{label}: missing raw chapters: {missing_raw}")
    if missing_extra:
        raise SystemExit(f"{label}: missing extra chapters: {missing_extra}")
    if unmapped_raw:
        raise SystemExit(f"{label}: unmapped raw chapters: {unmapped_raw}")
    if unmapped_extra:
        raise SystemExit(f"{label}: unmapped extra chapters: {unmapped_extra}")

    documents = []
    used = []
    exp_writes = []
    for slug, title, blurb, sources in groups:
        used.extend(sources)
        questions = []
        seen_extra = False
        extra_explanations = []
        for source in sources:
            is_extra = source.startswith("extra-")
            if is_extra:
                seen_extra = True
                chapter = extras[source]
            else:
                if seen_extra:
                    raise SystemExit(
                        f"{label}: raw source {source} must come before extra sources in {slug}"
                    )
                chapter = raw[source]
            source_questions = chapter["questions"]
            for raw_q in source_questions:
                if not is_extra and question_hash(raw_q) in REMOVED_QUESTIONS:
                    continue
                q = dict(raw_q)
                svgs = list(q.get("svg", []))
                if svgs:
                    svgs[0] = clean_svg(svgs[0], str(raw_q.get("n", "")))
                q["svg"] = svgs
                q["n"] = str(len(questions) + 1)
                q["marks"] = int(q.get("marks", 0))
                questions.append(q)
            if is_extra:
                answer_marks = sum(
                    int(a.get("marks") or 0) for raw_q in source_questions
                    for a in raw_q.get("answers", [])
                )
                question_marks = sum(int(q.get("marks", 0)) for q in source_questions)
                if answer_marks != question_marks:
                    raise SystemExit(
                        f"{label}: answer marks for extra chapter {source} "
                        f"are {answer_marks}, expected {question_marks}"
                    )
                source_explanations = chapter.get("explanations")
                if not isinstance(source_explanations, dict):
                    raise SystemExit(
                        f"{label}: extra chapter {source} has no explanations map"
                    )
                source_keys = {str(i) for i in range(1, len(source_questions) + 1)}
                if set(source_explanations) != source_keys:
                    raise SystemExit(
                        f"{label}: explanations for extra chapter {source} "
                        "do not match its questions"
                    )
                extra_explanations.append(source_explanations)

        extra_count = sum(len(e) for e in extra_explanations)
        raw_count = len(questions) - extra_count
        exp_path = os.path.join(EXPLANATIONS, slug + ".json")
        if not os.path.isfile(exp_path):
            raise SystemExit(f"{label}: missing explanation file for {slug}")
        explanations = load_json(exp_path)
        expected_keys = {str(i) for i in range(1, len(questions) + 1)}
        if set(explanations) != expected_keys:
            raise SystemExit(
                f"{label}: explanations for {slug} do not match {len(questions)} questions"
            )
        merged = {str(i): explanations[str(i)] for i in range(1, raw_count + 1)}
        next_key = raw_count + 1
        for source_explanations in extra_explanations:
            for i in range(1, len(source_explanations) + 1):
                merged[str(next_key)] = source_explanations[str(i)]
                next_key += 1
        if merged != explanations:
            exp_writes.append((exp_path, merged))

        documents.append(
            {
                "slug": slug,
                "title": title,
                "blurb": blurb,
                "paper": paper,
                "questions": questions,
            }
        )

    if sorted(used) != sorted(expected):
        raise SystemExit(f"{label}: a source chapter was mapped twice")

    os.makedirs(out_dir, exist_ok=True)
    for name in os.listdir(out_dir):
        if name.endswith(".json"):
            os.remove(os.path.join(out_dir, name))
    for doc in documents:
        with open(os.path.join(out_dir, doc["slug"] + ".json"), "w", encoding="utf-8") as f:
            json.dump(doc, f, ensure_ascii=False, separators=(",", ":"))
    for exp_path, merged in exp_writes:
        with open(exp_path, "w", encoding="utf-8") as f:
            json.dump(merged, f, ensure_ascii=False, separators=(",", ":"))

    questions = sum(len(doc["questions"]) for doc in documents)
    marks = sum(q["marks"] for doc in documents for q in doc["questions"])
    print(f"{label}: {len(documents)} chapters, {questions} questions, {marks} marks")
    for doc in documents:
        print(
            "  %-34s %3d q  %4d mk  [%s]"
            % (
                doc["title"],
                len(doc["questions"]),
                sum(q["marks"] for q in doc["questions"]),
                doc["slug"],
            )
        )
    return questions, marks


def main():
    q1, m1 = build(P1_RAW, P1_EXTRA, P1_OUT, P1_GROUPS, 1, "Paper 1")
    q2, m2 = build(P2_RAW, P2_EXTRA, P2_OUT, P2_GROUPS, 2, "Paper 2")
    print(f"Total: {len(P1_GROUPS) + len(P2_GROUPS)} chapters, {q1 + q2} questions, {m1 + m2} marks")


if __name__ == "__main__":
    main()
