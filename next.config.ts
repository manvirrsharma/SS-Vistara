import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* standard config for server-rendered database applications */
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
