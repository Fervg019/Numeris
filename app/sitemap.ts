import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export const dynamic = "force-static";
import { allChapters } from "@/lib/bank";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!SITE.indexable) return [];

  const routes: MetadataRoute.Sitemap = [
    { url: `${SITE.url}/`, lastModified: new Date(SITE.updated) },
    { url: `${SITE.url}/bank`, lastModified: new Date(SITE.updated) },
    { url: `${SITE.url}/search`, lastModified: new Date(SITE.updated) },
    { url: `${SITE.url}/about`, lastModified: new Date(SITE.updated) },
    { url: `${SITE.url}/contact`, lastModified: new Date(SITE.updated) },
    { url: `${SITE.url}/privacy`, lastModified: new Date(SITE.updated) },
    { url: `${SITE.url}/terms`, lastModified: new Date(SITE.updated) },
    { url: `${SITE.url}/licence`, lastModified: new Date(SITE.updated) },
    { url: `${SITE.url}/accessibility`, lastModified: new Date(SITE.updated) },
  ];

  for (const c of allChapters()) {
    routes.push({
      url: `${SITE.url}/chapter/${c.slug}`,
      lastModified: new Date(SITE.updated),
    });
  }

  return routes;
}
