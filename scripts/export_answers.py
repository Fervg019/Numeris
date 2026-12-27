"""Write the mark schemes as static files for the browser to load on reveal.

The question pages never carry the answers in their HTML.  Each chapter's key
lives in public/answers/<slug>.json, and the page fetches it only after the
scheme is unlocked and the student asks to see the answer.

Written explanations live in data/explanations/<slug>.json as {"<n>": "text"},
one chapter per file.  They are copied into the same output file.

Usage: python scripts/export_answers.py
"""

import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.normpath(os.path.join(HERE, ".."))
OUT = os.path.join(REPO, "public", "answers")
BANKS = [os.path.join(REPO, "data", "bank"), os.path.join(REPO, "data", "bank-p2")]
EXPLANATIONS = os.path.join(REPO, "data", "explanations")


def main():
    os.makedirs(OUT, exist_ok=True)
    total = 0
    for bank in BANKS:
        for file in sorted(os.listdir(bank)):
            if not file.endswith(".json"):
                continue
            with open(os.path.join(bank, file), encoding="utf-8") as f:
                chapter = json.load(f)
            exp_path = os.path.join(EXPLANATIONS, chapter["slug"] + ".json")
            explanations = {}
            if os.path.exists(exp_path):
                with open(exp_path, encoding="utf-8") as f:
                    explanations = json.load(f)
            rows = {}
            for q in chapter["questions"]:
                rows[q["n"]] = [
                    {k: v for k, v in a.items() if k != "image"}
                    for a in q.get("answers", [])
                ]
                if q.get("format") == "text":
                    steps = [str(s).strip() for s in q.get("steps", []) if str(s).strip()]
                    explanations[q["n"]] = "\n".join(steps)
            with open(os.path.join(OUT, chapter["slug"] + ".json"), "w", encoding="utf-8") as f:
                json.dump({"rows": rows, "explanations": explanations}, f, ensure_ascii=False)
            total += len(rows)
    print(f"{total} questions written to public/answers")


if __name__ == "__main__":
    main()
