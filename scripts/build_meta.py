"""Give every question a permanent id.

Reads the grouped banks (data/bank and data/bank-p2), computes a content hash
for each question, reuses the id already recorded for that hash in
data/meta/questions.json, and gives a new question the next free id for its
chapter. Writes:

    data/meta/questions.json   content hash -> {id, chapter, first_n}
    data/meta/ids.json         chapter slug -> ids in current question order

Ids look like ``alg-0014``. They never change when a chapter is renumbered or
reordered, and a retired id is never used again.

Run after scripts/regroup_bank.py whenever the grouped banks change, then run
scripts/export_practice_answers.py.

Usage: python scripts/build_meta.py
"""

import hashlib
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.normpath(os.path.join(HERE, ".."))
META_DIR = os.path.join(REPO, "data", "meta")
QUESTIONS_FILE = os.path.join(META_DIR, "questions.json")
IDS_FILE = os.path.join(META_DIR, "ids.json")
BANKS = {
    "bank": os.path.join(REPO, "data", "bank"),
    "bank-p2": os.path.join(REPO, "data", "bank-p2"),
}

# (bank folder, chapter slug, short code used in ids) in display order.
CHAPTERS = [
    ("bank", "number", "num"),
    ("bank", "powers-standard-form-accuracy", "pws"),
    ("bank", "algebra", "alg"),
    ("bank", "coordinate-geometry", "cg"),
    ("bank", "geometry", "geo"),
    ("bank", "trigonometry", "tri"),
    ("bank", "mensuration", "men"),
    ("bank", "transformations-and-vectors", "vec"),
    ("bank", "kinematics", "kin"),
    ("bank", "sets", "set"),
    ("bank", "probability", "prob"),
    ("bank", "statistics", "stat"),
    ("bank-p2", "p2-number", "n2"),
    ("bank-p2", "p2-algebra", "a2"),
    ("bank-p2", "p2-geometry", "g2"),
    ("bank-p2", "p2-trigonometry", "t2"),
    ("bank-p2", "p2-mensuration", "m2"),
    ("bank-p2", "p2-transformations-and-vectors", "v2"),
    ("bank-p2", "p2-kinematics", "k2"),
    ("bank-p2", "p2-sets", "s2"),
    ("bank-p2", "p2-probability", "pr2"),
    ("bank-p2", "p2-statistics", "st2"),
]

SEP = b"\x1f"


def question_hash(chapter, question, occurrence=1):
    """Canonical content hash. Changing this invalidates every id, so do not."""
    h = hashlib.sha256()

    def put(value):
        h.update(str(value).encode("utf-8"))
        h.update(SEP)

    put("v1")
    put(chapter)
    put(occurrence)
    put(int(question.get("marks", 0)))
    put(question.get("text") or "")
    for svg in question.get("svg", []):
        put(svg)
    answers = []
    for answer in question.get("answers", []):
        answers.append({
            key: answer[key]
            for key in ("answer", "image", "marks", "notes", "part")
            if key in answer
        })
    put(json.dumps(answers, ensure_ascii=False, sort_keys=True, separators=(",", ":")))
    return h.hexdigest()


def load_existing():
    if not os.path.isfile(QUESTIONS_FILE):
        return {"version": 1, "questions": {}, "counters": {}}
    with open(QUESTIONS_FILE, encoding="utf-8") as f:
        data = json.load(f)
    data.setdefault("version", 1)
    data.setdefault("questions", {})
    data.setdefault("counters", {})
    return data


def main():
    meta = load_existing()
    questions = meta["questions"]
    counters = {key: int(value) for key, value in meta.get("counters", {}).items()}

    # Never reuse an id, even if the counters field was lost or edited.
    for entry in questions.values():
        qid = entry.get("id", "")
        if "-" not in qid:
            continue
        code, _, suffix = qid.rpartition("-")
        if suffix.isdigit():
            counters[code] = max(counters.get(code, 0), int(suffix))

    ids_by_chapter = {}
    new_ids = 0
    total = 0

    for bank_name, slug, code in CHAPTERS:
        path = os.path.join(BANKS[bank_name], slug + ".json")
        if not os.path.isfile(path):
            raise SystemExit(f"Missing bank file: {path}")
        with open(path, encoding="utf-8") as f:
            chapter = json.load(f)
        ids = []
        seen = {}
        for question in chapter["questions"]:
            # Count identical content inside this chapter so duplicates get
            # separate ids.
            base = question_hash(slug, question)
            seen[base] = seen.get(base, 0) + 1
            occurrence = seen[base]
            digest = base if occurrence == 1 else question_hash(slug, question, occurrence)
            entry = questions.get(digest)
            if entry is None:
                counters[code] = counters.get(code, 0) + 1
                qid = f"{code}-{counters[code]:04d}"
                questions[digest] = {
                    "id": qid,
                    "chapter": slug,
                    "first_n": str(question.get("n", "")),
                }
                entry = questions[digest]
                new_ids += 1
            if not entry["id"].startswith(code + "-"):
                raise SystemExit(
                    f"Id {entry['id']} is recorded for {slug}, expected code {code}"
                )
            ids.append(entry["id"])
        if len(set(ids)) != len(ids):
            raise SystemExit(f"Duplicate ids in {slug}; fix the content hash logic")
        ids_by_chapter[slug] = ids
        total += len(ids)

    os.makedirs(META_DIR, exist_ok=True)
    meta["counters"] = counters
    meta["questions"] = questions
    with open(QUESTIONS_FILE, "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=1)
        f.write("\n")
    with open(IDS_FILE, "w", encoding="utf-8") as f:
        json.dump({"version": 1, "chapters": ids_by_chapter}, f, ensure_ascii=False, indent=1)
        f.write("\n")

    print(f"{total} questions, {new_ids} new ids")
    for slug, ids in ids_by_chapter.items():
        print(f"  {slug:<34} {ids[0]} .. {ids[-1]}")


if __name__ == "__main__":
    main()
