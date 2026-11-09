import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Rewrites time out after ~30s; chat uses a Route Handler instead so Gemini can finish.
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
