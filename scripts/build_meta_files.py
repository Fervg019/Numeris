"""Write public/robots.txt and public/sitemap.xml from lib/site.ts and the bank.

The site builds in two modes: a server build with cacheComponents and a static
export. Next.js metadata routes (app/robots.ts, app/sitemap.ts) cannot satisfy
both modes, because cacheComponents rejects `dynamic = "force-static"` while
`output: "export"` requires it. Static files in public/ work in both modes.

While SITE.indexable is false the site stays private: robots.txt blocks every
crawler and the sitemap is empty. Flipping SITE.indexable to true (after
Cambridge permission is in place) fills both in on the next run.

Run after scripts/build_meta.py and scripts/build_search_index.py.

Usage: python scripts/build_meta_files.py
"""

import json
import os
import re
import sys
from xml.sax.saxutils import escape

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.normpath(os.path.join(HERE, ".."))
SITE_TS = os.path.join(REPO, "lib", "site.ts")
PUBLIC = os.path.join(REPO, "public")
META_IDS = os.path.join(REPO, "data", "meta", "ids.json")
BANKS = {
    1: os.path.join(REPO, "data", "bank"),
    2: os.path.join(REPO, "data", "bank-p2"),
}
LAST_MODIFIED = "2026-12-24T00:00:00.000Z"

STATIC_PATHS = [
    "/",
    "/bank",
    "/search",
    "/mistakes",
    "/about",
    "/contact",
    "/accessibility",
    "/privacy",
    "/terms",
    "/licence",
]


def read_site():
    with open(SITE_TS, encoding="utf-8") as f:
        source = f.read()
    indexable = re.search(r"indexable:\s*(true|false)", source)
    url = re.search(r'url:\s*process\.env\.NEXT_PUBLIC_SITE_URL\s*\|\|\s*"([^"]+)"', source)
    if not indexable or not url:
        raise SystemExit("Could not read indexable/url from lib/site.ts")
    return indexable.group(1) == "true", url.group(1).rstrip("/")


def all_paths():
    paths = list(STATIC_PATHS)
    with open(META_IDS, encoding="utf-8") as f:
        ids_by_chapter = json.load(f)["chapters"]
    for paper in (1, 2):
        folder = BANKS[paper]
        for name in sorted(n for n in os.listdir(folder) if n.endswith(".json")):
            with open(os.path.join(folder, name), encoding="utf-8") as f:
                chapter = json.load(f)
            slug = chapter["slug"]
            ids = ids_by_chapter.get(slug) or []
            paths.append(f"/chapter/{slug}")
            paths.append(f"/chapter/{slug}/answers")
            paths.extend(f"/q/{qid}" for qid in ids)
    return paths


def main():
    indexable, url = read_site()
    os.makedirs(PUBLIC, exist_ok=True)
    robots_path = os.path.join(PUBLIC, "robots.txt")
    sitemap_path = os.path.join(PUBLIC, "sitemap.xml")

    if not indexable:
        with open(robots_path, "w", encoding="utf-8") as f:
            f.write("User-Agent: *\nDisallow: /\n")
        with open(sitemap_path, "w", encoding="utf-8") as f:
            f.write('<?xml version="1.0" encoding="UTF-8"?>\n')
            f.write('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>\n')
        print("Private mode: robots.txt blocks all crawlers, sitemap is empty.")
        return 0

    with open(robots_path, "w", encoding="utf-8") as f:
        f.write("User-Agent: *\nAllow: /\n")
        f.write(f"Sitemap: {url}/sitemap.xml\n")
        f.write(f"Host: {url}\n")

    paths = all_paths()
    with open(sitemap_path, "w", encoding="utf-8") as f:
        f.write('<?xml version="1.0" encoding="UTF-8"?>\n')
        f.write('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n')
        for path in paths:
            priority = "1.0" if path == "/" else "0.6"
            f.write(
                f"  <url><loc>{escape(url + path)}</loc>"
                f"<lastmod>{LAST_MODIFIED}</lastmod>"
                f"<changefreq>monthly</changefreq>"
                f"<priority>{priority}</priority></url>\n"
            )
        f.write("</urlset>\n")
    print(f"Indexable mode: {len(paths)} URLs written to public/sitemap.xml.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
