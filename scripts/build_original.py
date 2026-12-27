"""Compile authored text-first chapters into the bank the site reads.

Source: data/original/<slug>.json
Output: data/bank/<slug>.json (paper 1) or data/bank-p2/<slug>.json (paper 2)

An authored question is stored as text with KaTeX maths in $...$ (inline) or
$$...$$ (display), an optional separate figure with alt text, its own hint,
worked steps and a final answer for each part. This script checks the source,
derives the plain search text and writes the question in the shape the pages
use. It never touches the legacy sheet questions in other chapters.

Run after editing data/original/, then run:

    python scripts/build_meta.py
    python scripts/export_answers.py
    python scripts/export_practice_answers.py
    python scripts/build_search_index.py
    python scripts/check_content.py

Usage: python scripts/build_original.py
"""

import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.normpath(os.path.join(HERE, ".."))
SOURCE_DIR = os.path.join(REPO, "data", "original")
BANKS = {
    1: os.path.join(REPO, "data", "bank"),
    2: os.path.join(REPO, "data", "bank-p2"),
}

SYMBOLS = [
    (r"\\times", "×"),
    (r"\\cdot", "·"),
    (r"\\div", "÷"),
    (r"\\pm", "±"),
    (r"\\le", "≤"),
    (r"\\ge", "≥"),
    (r"\\ne", "≠"),
    (r"\\pi", "π"),
    (r"\\theta", "θ"),
    (r"\\alpha", "α"),
    (r"\\beta", "β"),
    (r"\\circ", "°"),
    (r"\\degree", "°"),
    (r"\\ldots", "…"),
    (r"\\dots", "…"),
    (r"\\left", ""),
    (r"\\right", ""),
    (r"\\;", " "),
    (r"\\,", " "),
    (r"\\!", ""),
    (r"\\quad", " "),
    (r"\\text{", "{"),
    (r"\\mathrm{", "{"),
    (r"\\{", "("),
    (r"\\}", ")"),
    (r"\\ ", " "),
]


def latex_to_text(text):
    """Readable plain text for search and page descriptions."""
    s = text or ""
    s = re.sub(r"\\d?frac\{([^{}]*)\}\{([^{}]*)\}", r"\1/\2", s)
    s = re.sub(r"\\sqrt\{([^{}]*)\}", r"sqrt(\1)", s)
    for pattern, plain in SYMBOLS:
        s = s.replace(pattern, plain)
    s = s.replace("$", "")
    s = s.replace("{", "").replace("}", "")
    s = re.sub(r"\s+", " ", s).strip()
    return s


def compile_question(raw, where):
    parts = raw.get("parts") or []
    errors = []
    if not (raw.get("stem") or "").strip():
        errors.append(f"{where}: missing stem")
    if not parts:
        errors.append(f"{where}: missing parts")
    seen_labels = set()
    out_parts = []
    answers = []
    for i, part in enumerate(parts):
        label = (part.get("label") or "").strip()
        prompt = (part.get("prompt") or "").strip()
        answer = (part.get("answer") or "").strip()
        marks = int(part.get("marks") or 0)
        if not label:
            errors.append(f"{where}: part {i + 1} has no label")
        elif label in seen_labels:
            errors.append(f"{where}: label {label} is used twice")
        seen_labels.add(label)
        if not prompt:
            errors.append(f"{where}: part {label} has no prompt")
        if not answer:
            errors.append(f"{where}: part {label} has no answer")
        if marks <= 0:
            errors.append(f"{where}: part {label} has no marks")
        out_parts.append({"label": label, "marks": marks, "prompt": prompt})
        answers.append(
            {
                "part": label,
                "answer": answer,
                "notes": (part.get("notes") or "").strip(),
                "marks": marks,
            }
        )
    marks = sum(p["marks"] for p in out_parts)
    hint = (raw.get("hint") or "").strip()
    steps = [str(s).strip() for s in raw.get("steps") or [] if str(s).strip()]
    if not hint:
        errors.append(f"{where}: missing hint")
    if not steps:
        errors.append(f"{where}: missing worked steps")
    if hint and steps and hint == steps[0]:
        errors.append(f"{where}: hint repeats the first worked step")
    figure = raw.get("figure") or None
    if figure is not None:
        if not (figure.get("svg") or "").strip():
            errors.append(f"{where}: figure has no svg")
        if not (figure.get("alt") or "").strip():
            errors.append(f"{where}: figure has no alt text")
        figure = {"svg": figure["svg"].strip(), "alt": figure["alt"].strip()}
    if raw.get("marks") is not None and int(raw["marks"]) != marks:
        errors.append(f"{where}: marks say {raw['marks']}, parts add to {marks}")
    if not re.fullmatch(r"[0-9]+[a-z]?", str(raw.get("n", ""))):
        errors.append(f"{where}: question number {raw.get('n')!r} is not valid")
    if errors:
        return None, errors

    stem = raw["stem"].strip()
    plain = [latex_to_text(stem)]
    for part in out_parts:
        plain.append(f"{part['label']} {latex_to_text(part['prompt'])}")
    compiled = {
        "n": str(raw["n"]),
        "marks": marks,
        "format": "text",
        "stem": stem,
        "parts": out_parts,
        "text": " ".join(plain).strip(),
        "hint": hint,
        "steps": steps,
        "answers": answers,
        "svg": [],
    }
    if figure is not None:
        compiled["figure"] = figure
    return compiled, []


def main():
    if not os.path.isdir(SOURCE_DIR):
        raise SystemExit("data/original is missing.")
    files = sorted(n for n in os.listdir(SOURCE_DIR) if n.endswith(".json"))
    if not files:
        raise SystemExit("No source chapters in data/original.")
    errors = []
    written = 0
    for name in files:
        with open(os.path.join(SOURCE_DIR, name), encoding="utf-8") as f:
            raw = json.load(f)
        slug = raw.get("slug") or os.path.splitext(name)[0]
        paper = int(raw.get("paper") or 1)
        if paper not in BANKS:
            errors.append(f"{name}: paper must be 1 or 2")
            continue
        title = (raw.get("title") or "").strip()
        blurb = (raw.get("blurb") or "").strip()
        if not title:
            errors.append(f"{name}: missing title")
        if not blurb:
            errors.append(f"{name}: missing blurb")
        raw_questions = raw.get("questions") or []
        if not raw_questions:
            errors.append(f"{name}: no questions")
            continue
        numbers = [str(q.get("n", "")) for q in raw_questions]
        if len(set(numbers)) != len(numbers):
            errors.append(f"{name}: duplicate question numbers")
        questions = []
        for q in raw_questions:
            where = f"{slug} Q{q.get('n', '?')}"
            compiled, problems = compile_question(q, where)
            errors.extend(problems)
            if compiled is not None:
                questions.append(compiled)
        if errors:
            continue
        chapter = {
            "slug": slug,
            "title": title,
            "blurb": blurb,
            "paper": paper,
            "format": "text",
            "questions": questions,
        }
        out_path = os.path.join(BANKS[paper], slug + ".json")
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(chapter, f, ensure_ascii=False, indent=1)
            f.write("\n")
        marks = sum(q["marks"] for q in questions)
        print(f"{slug}: {len(questions)} questions, {marks} marks -> data/{os.path.relpath(out_path, os.path.join(REPO, 'data'))}")
        written += 1
    if errors:
        print(f"{len(errors)} problem(s) in data/original:")
        for problem in errors:
            print("  -", problem)
        return 1
    print(f"Compiled {written} authored chapter(s).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
