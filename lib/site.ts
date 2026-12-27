/**
 * Site-wide facts. Change the email and site URL here when they are ready.
 * Indexing stays off until Cambridge permission is in place.
 */
export const SITE = {
  name: "numeris",
  email: "fasihajmal019@gmail.com",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://numeris.study",
  updated: "25 December 2026",
  indexable: false,
} as const;
