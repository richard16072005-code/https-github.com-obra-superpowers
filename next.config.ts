import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PDF library runs on the server only
  serverExternalPackages: ["@react-pdf/renderer", "sharp"],
  experimental: {
    // Photos from a phone camera can be several MB each
    serverActions: { bodySizeLimit: "40mb" },
  },
};

export default nextConfig;
