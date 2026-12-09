import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Exercise photos never change at the same file name: the phone keeps each one after its first download.
  async headers() {
    return [{ source: "/exercises/:file*.webp", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] }];
  },
};

export default nextConfig;
