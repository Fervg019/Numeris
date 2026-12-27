import type { NextConfig } from "next";

const isStaticExport = process.env.NUMERIS_STATIC_EXPORT === "1";

// Extra dev hostnames (for example the preview proxy) come from the environment,
// so no live hostname is written to the repository.
const devOrigins = ["127.0.0.1", "localhost"];
for (const origin of (process.env.NEXT_ALLOWED_DEV_ORIGIN || "").split(",")) {
  const trimmed = origin.trim();
  if (trimmed && !devOrigins.includes(trimmed)) devOrigins.push(trimmed);
}

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  ...(isStaticExport
    ? { output: "export" as const }
    : { cacheComponents: true, partialPrefetching: true }),
  /* The static export gets the same headers from public/_headers on Cloudflare. */
  ...(isStaticExport
    ? {}
    : {
        async headers() {
          return [{ source: "/:path*", headers: securityHeaders }];
        },
      }),
  allowedDevOrigins: devOrigins,
  devIndicators: false,
  // lib/bank.ts reads the bank JSON at runtime, so server traces must include it.
  outputFileTracingIncludes: {
    "/*": ["./data/bank/**/*", "./data/bank-p2/**/*", "./data/meta/**/*"],
  },
};

export default nextConfig;
