import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: {
    position: 'top-right',
  },
  allowedDevOrigins: ['192.168.0.111'],
};

export default nextConfig;
