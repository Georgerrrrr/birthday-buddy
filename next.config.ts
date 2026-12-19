import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server build for Docker / your own server.
  output: "standalone",
  // Migrations are read at startup, so ship them with the server.
  outputFileTracingIncludes: { "/*": ["./drizzle/**/*", "./assets/**/*", "./public/email/**/*"] },
  poweredByHeader: false,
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
