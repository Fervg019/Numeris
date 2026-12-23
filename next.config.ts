import type { NextConfig } from "next";

const isStaticExport = process.env.NUMERIS_STATIC_EXPORT === "1";

// Extra dev hostnames (for example the preview proxy) come from the environment,
// so no live hostname is written to the repository.
const devOrigins = ["127.0.0.1", "localhost"];
for (const origin of (process.env.NEXT_ALLOWED_DEV_ORIGIN || "").split(",")) {
  const trimmed = origin.trim();
  if (trimmed && !devOrigins.includes(trimmed)) devOrigins.push(trimmed);
}

const nextConfig: NextConfig = {
  ...(isStaticExport
    ? { output: "export" as const }
    : { cacheComponents: true, partialPrefetching: true }),
  allowedDevOrigins: devOrigins,
  devIndicators: false,
  // lib/bank.ts reads the bank JSON at runtime, so server traces must include it.
  outputFileTracingIncludes: {
    "/*": ["./data/bank/**/*", "./data/bank-p2/**/*", "./data/meta/**/*"],
  },
};

export default nextConfig;
