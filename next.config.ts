import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "media.newindianexpress.com",
        port: "",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "jaipurbookmark.org",
        port: "",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
