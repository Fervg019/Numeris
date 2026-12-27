"""Write one small answer file per question for the practice page.

The practice page loads answers only when the student presses Hint or Show
answer. One question per file keeps that request small. Printed mark-scheme
images (``image`` on a scheme row) are written as static files under
public/answers/img/ and the row points at the file, so the JSON stays small and
the browser can cache each image on its own.

Output: public/answers/q/<id>.json
    {"id": "...", "rows": [...], "explanation": "..."}
        row.image is "/answers/img/<id>-<row>.png" when the row has an image.

Run after scripts/build_meta.py.

Usage: python scripts/export_practice_answers.py
"""

import base64
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.normpath(os.path.join(HERE, ".."))
META_IDS = os.path.join(REPO, "data", "meta", "ids.json")
EXPLANATIONS = os.path.join(REPO, "data", "explanations")
OUT = os.path.join(REPO, "public", "answers", "q")
IMG_OUT = os.path.join(REPO, "public", "answers", "img")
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

EXTENSIONS = {"png": "png", "jpeg": "jpg", "jpg": "jpg", "gif": "gif", "webp": "webp", "svg+xml": "svg"}


def write_image(image, qid, row_index):
    """Write a data URL as a static file and return its public path."""
    if not image.startswith("data:"):
        return image
    head, _, payload = image.partition(",")
    mime = head[len("data:"):].split(";")[0]
    ext = EXTENSIONS.get(mime.split("/")[-1], "png")
    name = f"{qid}-{row_index}.{ext}"
    with open(os.path.join(IMG_OUT, name), "wb") as f:
        f.write(base64.b64decode(payload))
    return "/answers/img/" + name


def main():
    if not os.path.isfile(META_IDS):
        raise SystemExit("data/meta/ids.json not found. Run python scripts/build_meta.py first.")
    with open(META_IDS, encoding="utf-8") as f:
        ids_data = json.load(f)["chapters"]

    os.makedirs(OUT, exist_ok=True)
    os.makedirs(IMG_OUT, exist_ok=True)
    for folder in (OUT, IMG_OUT):
        for name in os.listdir(folder):
            if not name.endswith(".json") and folder is IMG_OUT:
                os.remove(os.path.join(folder, name))
            elif name.endswith(".json") and folder is OUT:
                os.remove(os.path.join(folder, name))

    total = 0
    with_image = 0
    no_explanation = 0
    images_written = 0
    total_bytes = 0

    for bank_name, slug in CHAPTERS:
        with open(os.path.join(BANKS[bank_name], slug + ".json"), encoding="utf-8") as f:
            chapter = json.load(f)
        ids = ids_data.get(slug)
        questions = chapter["questions"]
        if not ids or len(ids) != len(questions):
            raise SystemExit(
                f"Ids for {slug} are out of date ({len(ids or [])} ids, "
                f"{len(questions)} questions). Run python scripts/build_meta.py."
            )
        explanations = {}
        exp_path = os.path.join(EXPLANATIONS, slug + ".json")
        if os.path.isfile(exp_path):
            with open(exp_path, encoding="utf-8") as f:
                explanations = json.load(f)

        for i, question in enumerate(questions):
            qid = ids[i]
            rows = []
            for j, row in enumerate(question.get("answers", [])):
                row = dict(row)
                if row.get("image"):
                    row["image"] = write_image(row["image"], qid, j)
                    images_written += 1
                rows.append(row)
            entry = {"id": qid, "rows": rows, "explanation": ""}
            if question.get("format") == "text":
                steps = [str(s).strip() for s in question.get("steps", []) if str(s).strip()]
                entry["explanation"] = "\n".join(steps)
                entry["hint"] = question.get("hint", "")
                entry["steps"] = steps
            else:
                entry["explanation"] = explanations.get(str(i + 1)) or explanations.get(
                    str(question["n"]), ""
                )
            explanation = entry["explanation"]
            if not explanation:
                no_explanation += 1
            if any(row.get("image") for row in rows):
                with_image += 1
            out_path = os.path.join(OUT, qid + ".json")
            with open(out_path, "w", encoding="utf-8") as f:
                json.dump(
                    entry,
                    f,
                    ensure_ascii=False,
                    separators=(",", ":"),
                )
            total += 1
            total_bytes += os.path.getsize(out_path)

    print(
        f"{total} answer files written to public/answers/q "
        f"({total_bytes / 1024:.0f} KB total, largest single file "
        f"{max(os.path.getsize(os.path.join(OUT, n)) for n in os.listdir(OUT)) / 1024:.1f} KB)"
    )
    print(
        f"  with scheme image: {with_image}; image files: {images_written}; "
        f"without explanation: {no_explanation}"
    )


if __name__ == "__main__":
    main()
