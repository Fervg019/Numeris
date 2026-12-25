import type { MetadataRoute } from "next";
import { allChapters } from "@/lib/bank";
import { SITE } from "@/lib/site";

export const dynamic = "force-static";

/** Empty while the site is private study only. Flipping SITE.indexable fills it in. */
export default function sitemap(): MetadataRoute.Sitemap {
  if (!SITE.indexable) return [];
  const paths = [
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
  ];
  for (const chapter of allChapters()) {
    paths.push(`/chapter/${chapter.slug}`, `/chapter/${chapter.slug}/answers`);
    for (const question of chapter.questions) paths.push(`/q/${question.id}`);
  }
  return paths.map((path) => ({
    url: `${SITE.url}${path}`,
    lastModified: new Date("2026-12-24T00:00:00.000Z"),
    changeFrequency: "monthly" as const,
    priority: path === "/" ? 1 : 0.6,
  }));
}
