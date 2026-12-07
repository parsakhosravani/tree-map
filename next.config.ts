import type { NextConfig } from "next";

// BASE_PATH is set by the GitHub Pages workflow (site lives under /tree-map).
const basePath = process.env.BASE_PATH || "";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: "export",
  basePath,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};

export default nextConfig;
