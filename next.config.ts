import type { NextConfig } from "next";

// The demo store is served at jakecushway.ca/webstore-template, so everything lives under
// that path. For a store at the root of its own domain, set BASE_PATH to an empty value
// (or change the default here to "").
const basePath = process.env.BASE_PATH ?? "/webstore-template";

const nextConfig: NextConfig = {
  basePath,
  // Lets lib/base.ts read the same value in the browser.
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  // Send the bare domain to the store instead of a 404.
  async redirects() {
    return basePath ? [{ source: "/", destination: basePath, basePath: false, permanent: false }] : [];
  },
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
