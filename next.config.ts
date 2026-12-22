import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server build for Docker / your own server.
  output: "standalone",
  // Migrations are read at startup, so ship them with the server.
  outputFileTracingIncludes: { "/*": ["./drizzle/**/*", "./assets/**/*", "./public/email/**/*"] },
  poweredByHeader: false,
  // Private pages never belong in search results.
  async headers() {
    return ["dashboard", "calendar", "people", "settings", "login", "signup", "api"].map((p) => ({
      source: `/${p}/:path*`,
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
    }));
  },
  /* config options here */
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
