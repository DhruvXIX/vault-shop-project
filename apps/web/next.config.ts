import type { NextConfig } from "next";

// Keep this list in sync with ALLOWED_IMAGE_HOSTS in apps/web/lib/format.ts.
const imageHosts = [
  "picsum.photos",
  "images.unsplash.com",
  "upload.wikimedia.org",
  "commons.wikimedia.org",
  "m.media-amazon.com",
  "i.imgur.com",
];

const nextConfig: NextConfig = {
  transpilePackages: ["@vault/shared", "@vault/db", "@vault/ui"],
  images: {
    remotePatterns: [
      ...imageHosts.flatMap((hostname) => [
        { protocol: "https" as const, hostname },
        { protocol: "http" as const, hostname },
      ]),
      { protocol: "https", hostname: "**.r2.cloudflarestorage.com" },
      { protocol: "https", hostname: "**.r2.dev" },
    ],
  },
};

export default nextConfig;
