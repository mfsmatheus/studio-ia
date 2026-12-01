import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /*
   * Gera um servidor Node autocontido em .next/standalone — a imagem Docker
   * final não precisa de node_modules nem do código-fonte.
   */
  output: "standalone",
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
