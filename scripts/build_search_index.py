"""Build the search list the /search page loads.

Output: public/search-index.json
    {"version": 1, "questions": [
        {"id": "...", "n": "5", "slug": "algebra", "chapter": "Algebra",
         "paper": 1, "marks": 3, "blurb": "...", "text": "..."}
    ]}

The search page matches words from the question text, the chapter title and
blurb, and the question number, and shows only the chapter, question number and
marks. The extracted text is not shown in the result list.

Run after scripts/build_meta.py.

Usage: python scripts/build_search_index.py
"""

import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.normpath(os.path.join(HERE, ".."))
META_IDS = os.path.join(REPO, "data", "meta", "ids.json")
OUT = os.path.join(REPO, "public", "search-index.json")
BANKS = {
    "bank": os.path.join(REPO, "data", "bank"),
    "bank-p2": os.path.join(REPO, "data", "bank-p2"),
}

CHAPTERS = [
    ("bank", "number"),
    ("bank", "powers-standard-form-accuracy"),
    ("bank", "algebra"),
    ("bank", "coordinate-geometry"),
    ("bank", "geometry"),
    ("bank", "trigonometry"),
    ("bank", "mensuration"),
    ("bank", "transformations-and-vectors"),
    ("bank", "kinematics"),
    ("bank", "sets"),
    ("bank", "probability"),
    ("bank", "statistics"),
    ("bank-p2", "p2-number"),
    ("bank-p2", "p2-algebra"),
    ("bank-p2", "p2-geometry"),
    ("bank-p2", "p2-trigonometry"),
    ("bank-p2", "p2-mensuration"),
    ("bank-p2", "p2-transformations-and-vectors"),
    ("bank-p2", "p2-kinematics"),
    ("bank-p2", "p2-sets"),
    ("bank-p2", "p2-probability"),
    ("bank-p2", "p2-statistics"),
]


def main():
    if not os.path.isfile(META_IDS):
        raise SystemExit("data/meta/ids.json not found. Run python scripts/build_meta.py first.")
    with open(META_IDS, encoding="utf-8") as f:
        ids_data = json.load(f)["chapters"]

    entries = []
    for bank_name, slug in CHAPTERS:
        with open(os.path.join(BANKS[bank_name], slug + ".json"), encoding="utf-8") as f:
            chapter = json.load(f)
        ids = ids_data.get(slug)
        questions = chapter["questions"]
        if not ids or len(ids) != len(questions):
            raise SystemExit(
                f"Ids for {slug} are out of date. Run python scripts/build_meta.py."
            )
        for i, question in enumerate(questions):
            entries.append(
                {
                    "id": ids[i],
                    "n": str(question.get("n", "")),
                    "slug": slug,
                    "chapter": chapter["title"],
                    "paper": 1 if bank_name == "bank" else 2,
                    "marks": int(question.get("marks") or 0),
                    "blurb": (chapter.get("blurb") or "").strip(),
                    "text": (question.get("text") or "").strip(),
                }
            )

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump({"version": 1, "questions": entries}, f, ensure_ascii=False, separators=(",", ":"))
    print(f"{len(entries)} questions written to public/search-index.json ({os.path.getsize(OUT) / 1024:.0f} KB)")


if __name__ == "__main__":
    main()
