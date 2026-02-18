import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Required for the production Docker image (copies only minimal output)
  output: 'standalone',
};

export default nextConfig;
