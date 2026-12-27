"""Read-only content check for the question bank and the exported files.

Checks the data the pages rely on:
- every chapter has a title and a blurb, and at least one question
- every question has a sheet, a positive mark count and a stable id
- ids are unique and listed in data/meta/ids.json in question order
- every question has an answer file, with no blank "—" answer rows
- every scheme image path exists in public/, and no data URLs remain in the
  answer files
- the search list and the chapter answer keys cover every question

Exit code 0 when all checks pass, 1 when any check fails.

Usage: python scripts/check_content.py
"""

import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.normpath(os.path.join(HERE, ".."))
BANKS = ["bank", "bank-p2"]
PUBLIC = os.path.join(REPO, "public")

problems = []


def fail(message):
    problems.append(message)


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def check_text_question(where, question):
    """Text questions need a stem, marked parts, their own hint, steps and answers."""
    parts = question.get("parts") or []
    if not (question.get("stem") or "").strip():
        fail(f"{where}: text question has no stem")
    if not parts:
        fail(f"{where}: text question has no parts")
        return
    total = 0
    answers = {str(a.get("part") or ""): a for a in question.get("answers", [])}
    for i, part in enumerate(parts):
        label = part.get("label") or f"part {i + 1}"
        if not (part.get("prompt") or "").strip():
            fail(f"{where}: {label} has no prompt")
        row = answers.get(str(part.get("label") or ""))
        if not row or not (row.get("answer") or "").strip():
            fail(f"{where}: {label} has no answer")
        marks = int(part.get("marks") or 0)
        if marks <= 0:
            fail(f"{where}: {label} has no marks")
        total += marks
    if total != int(question.get("marks") or 0):
        fail(f"{where}: part marks add to {total}, question says {question.get('marks')}")
    hint = (question.get("hint") or "").strip()
    steps = [str(s).strip() for s in question.get("steps") or [] if str(s).strip()]
    if not hint:
        fail(f"{where}: text question has no hint")
    if not steps:
        fail(f"{where}: text question has no worked steps")
    if hint and steps and hint == steps[0]:
        fail(f"{where}: hint repeats the first worked step")
    figure = question.get("figure") or {}
    if figure and (not (figure.get("alt") or "").strip() or not (figure.get("svg") or "").strip()):
        fail(f"{where}: figure needs both svg and alt text")
    texts = [("stem", question.get("stem")), ("hint", hint)]
    texts += [(f"prompt {p.get('label')}", p.get("prompt")) for p in parts]
    texts += [
        (f"answer {a.get('part')}", a.get("answer")) for a in question.get("answers", [])
    ]
    texts += [(f"step {i + 1}", s) for i, s in enumerate(steps)]
    for name, value in texts:
        if (value or "").count("$") % 2:
            fail(f"{where}: {name} has an odd number of $ signs")


def main():
    meta_ids_path = os.path.join(REPO, "data", "meta", "ids.json")
    if not os.path.isfile(meta_ids_path):
        fail("data/meta/ids.json is missing. Run python scripts/build_meta.py.")
        return report()
    ids_by_chapter = load(meta_ids_path).get("chapters", {})

    search_path = os.path.join(PUBLIC, "search-index.json")
    search_entries = None
    search_ids = set()
    if os.path.isfile(search_path):
        search_data = load(search_path)
        if isinstance(search_data.get("chapters"), list):
            # Version 2: chapter facts once, then [id, n, marks, text] per question.
            search_entries = [
                entry
                for chapter_entry in search_data["chapters"]
                for entry in chapter_entry.get("questions", [])
            ]
            search_ids = {entry[0] for entry in search_entries if entry}
        else:
            search_entries = search_data.get("questions", [])
            search_ids = {entry.get("id") for entry in search_entries}
    else:
        fail("public/search-index.json is missing. Run python scripts/build_search_index.py.")

    seen_ids = set()
    chapters = 0
    questions_total = 0

    for bank in BANKS:
        folder = os.path.join(REPO, "data", bank)
        files = sorted(name for name in os.listdir(folder) if name.endswith(".json"))
        if not files:
            fail(f"data/{bank} has no chapter files.")
        for name in files:
            chapter = load(os.path.join(folder, name))
            slug = chapter.get("slug")
            chapters += 1
            if not slug:
                fail(f"data/{bank}/{name}: missing slug")
                continue
            if not (chapter.get("title") or "").strip():
                fail(f"{slug}: missing title")
            if not (chapter.get("blurb") or "").strip():
                fail(f"{slug}: missing blurb")
            questions = chapter.get("questions") or []
            if not questions:
                fail(f"{slug}: has no questions")
            ids = ids_by_chapter.get(slug)
            if not ids or len(ids) != len(questions):
                fail(f"{slug}: data/meta/ids.json is out of date. Run python scripts/build_meta.py.")
                continue
            if len(set(ids)) != len(ids):
                fail(f"{slug}: duplicate ids in data/meta/ids.json")

            legacy_key_path = os.path.join(PUBLIC, "answers", slug + ".json")
            legacy_key = load(legacy_key_path) if os.path.isfile(legacy_key_path) else None
            if legacy_key is None:
                fail(f"{slug}: public/answers/{slug}.json is missing. Run python scripts/export_answers.py.")

            for i, question in enumerate(questions):
                qid = ids[i]
                n = str(question.get("n", i + 1))
                questions_total += 1
                where = f"{slug} Q{n} ({qid})"
                if qid in seen_ids:
                    fail(f"{where}: id is used more than once")
                seen_ids.add(qid)
                is_text = question.get("format") == "text"
                if is_text:
                    check_text_question(where, question)
                elif not question.get("svg"):
                    fail(f"{where}: no question sheet")
                if int(question.get("marks") or 0) <= 0:
                    fail(f"{where}: marks are not above zero")
                if legacy_key is not None and n not in legacy_key.get("rows", {}):
                    fail(f"{where}: missing from public/answers/{slug}.json")
                if search_entries is not None and qid not in search_ids:
                    fail(f"{where}: missing from public/search-index.json")

                key_path = os.path.join(PUBLIC, "answers", "q", qid + ".json")
                if not os.path.isfile(key_path):
                    fail(f"{where}: public/answers/q/{qid}.json is missing. Run python scripts/export_practice_answers.py.")
                    continue
                key = load(key_path)
                if key.get("id") != qid:
                    fail(f"{where}: answer file id does not match")
                if is_text and (not (key.get("hint") or "").strip() or not key.get("steps")):
                    fail(
                        f"{where}: answer file is missing the hint or worked steps. "
                        "Run python scripts/export_practice_answers.py."
                    )
                for j, row in enumerate(key.get("rows", [])):
                    answer = (row.get("answer") or "").strip()
                    if answer == "—":
                        fail(f"{where}: row {j + 1} has a blank '—' answer")
                    image = row.get("image") or ""
                    if image.startswith("data:"):
                        fail(f"{where}: row {j + 1} still has an inline data URL image. Run python scripts/export_practice_answers.py.")
                    elif image:
                        path = os.path.join(PUBLIC, image.lstrip("/"))
                        if not os.path.isfile(path):
                            fail(f"{where}: row {j + 1} image file is missing: {image}")
                    if not (image or answer or (row.get("notes") or "").strip() or row.get("marks") is not None):
                        fail(f"{where}: row {j + 1} has no content")

    if search_entries is not None and len(search_entries) != questions_total:
        fail(
            f"public/search-index.json has {len(search_entries)} questions, expected {questions_total}. "
            "Run python scripts/build_search_index.py."
        )

    print(f"Checked {chapters} chapters, {questions_total} questions.")
    return report()


def report():
    if problems:
        print(f"{len(problems)} problem(s) found:")
        for problem in problems[:50]:
            print("  -", problem)
        if len(problems) > 50:
            print(f"  ... and {len(problems) - 50} more")
        return 1
    print("All content checks passed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
