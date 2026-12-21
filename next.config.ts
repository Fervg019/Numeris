import type { NextConfig } from "next";

const isStaticExport = process.env.NUMERIS_STATIC_EXPORT === "1";

const nextConfig: NextConfig = {
  ...(isStaticExport
    ? { output: "export" as const }
    : { cacheComponents: true, partialPrefetching: true }),
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  devIndicators: false,
};

export default nextConfig;
