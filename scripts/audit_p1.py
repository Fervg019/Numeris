"""Audit the P1 bank JSON: scheme crops, marks, numbering, duplicates."""
import collections
import hashlib
import json
import os
import re
import sys

ROOT = os.environ.get(
    "NUMERIS_P1_OUT",
    os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data", "raw-bank")),
)


def main():
    problems = 0
    seen = collections.defaultdict(list)
    total_q = total_img = total_marks = 0
    for f in sorted(os.listdir(ROOT)):
        if not f.endswith(".json"):
            continue
        d = json.load(open(os.path.join(ROOT, f), encoding="utf-8"))
        qs = d["questions"]
        no_scheme = [q["n"] for q in qs if not any(a.get("image") for a in q["answers"])]
        text_rows = [q["n"] for q in qs for a in q["answers"] if not a.get("image")]
        zero = [q["n"] for q in qs if q["marks"] <= 0]
        nums = [q["n"] for q in qs]
        bad_num = nums != [str(i + 1) for i in range(len(qs))]
        no_svg = [q["n"] for q in qs if not q.get("svg")]
        dup = [k for k, v in collections.Counter(nums).items() if v > 1]
        for q in qs:
            key = hashlib.sha1("".join(q["svg"]).encode()).hexdigest()
            seen[key].append((f[:-5], q["n"]))
        for flag, label in (
            (no_scheme, "no-scheme"),
            (text_rows, "text-row"),
            (zero, "zero-marks"),
            (no_svg, "no-svg"),
            (dup, "dup-n"),
        ):
            if flag:
                problems += len(flag)
        imgs = sum(len(q["answers"]) for q in qs)
        total_q += len(qs)
        total_img += imgs
        total_marks += sum(q["marks"] for q in qs)
        bad = " ".join(
            "%s:%s" % (name, ",".join(flag))
            for name, flag in (
                ("no-scheme", no_scheme),
                ("text-row", text_rows),
                ("zero-marks", zero),
                ("no-svg", no_svg),
                ("dup-n", dup),
                ("bad-order", bad_num),
            )
            if flag
        )
        flag = "  " + bad if bad else ""
        if bad_num:
            problems += 1
        if flag:
            problems += 1
        print("%-38s q%-4d marks%-4d scheme %d/%d  crops %d%s" % (
            f[:-5], len(qs), sum(q["marks"] for q in qs),
            sum(1 for q in qs if any(a.get("image") for a in q["answers"])),
            len(qs), imgs, flag,
        ))
    dups = [v for v in seen.values() if len(v) > 1]
    for v in dups:
        print("duplicate sheet:", v)
    print("total %d questions, %d marks, %d scheme crops, %d duplicate groups, %d problems"
          % (total_q, total_marks, total_img, len(dups), problems + len(dups)))
    return 1 if problems or dups else 0


if __name__ == "__main__":
    sys.exit(main())
