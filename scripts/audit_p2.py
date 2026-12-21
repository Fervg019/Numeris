"""Audit the P2 bank JSON: placeholders, mark mismatches, emptiness."""
import os, json, re, sys

ROOT = os.environ.get(
    "NUMERIS_P2_OUT",
    os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data", "raw-bank-p2")),
)

for f in sorted(os.listdir(ROOT)):
    d = json.load(open(os.path.join(ROOT, f), encoding="utf-8"))
    qs = d["questions"]
    ph = mis = img = frag = 0
    misq = []
    for q in qs:
        ans = q["answers"]
        txt = " ".join((a.get("answer") or "") + " " + (a.get("notes") or "") for a in ans)
        if "No scheme block" in txt:
            ph += 1
            continue
        if any(a.get("image") for a in ans):
            img += 1
            continue
        got = sum(a["marks"] or 0 for a in ans)
        if got != q["marks"]:
            mis += 1
            if len(misq) < 8:
                misq.append("%s:%d/%d" % (q["n"], got, q["marks"]))
        if any(re.fullmatch(r"[\s\W_]*", (a.get("answer") or "").strip() or "x") for a in ans):
            frag += 1
    print("%-52s q%3d | no-scheme %2d | img %2d | mark-mismatch %2d | fragment %2d  %s" % (
        f[:-5], len(qs), ph, img, mis, frag, " ".join(misq)))
