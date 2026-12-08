import type { NextConfig } from "next";
import dotenv from "dotenv";
import path from "path";

// Load API keys from D:\Hackathon Project\keys\.env
dotenv.config({ path: path.resolve(process.cwd(), "keys", ".env") });

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
