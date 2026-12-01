import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@vault/shared", "@vault/db", "@vault/ui"],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "picsum.photos" },
      { protocol: "https", hostname: "**.r2.cloudflarestorage.com" },
    ],
  },
};

export default nextConfig;
