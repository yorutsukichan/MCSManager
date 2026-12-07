import path from "node:path";
import { fileURLToPath } from "node:url";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const languagesDir = path.resolve(__dirname, "../languages");

/** @type {(phase: string) => import('next').NextConfig} */
export default function nextConfig(phase) {
  const isDev = phase === PHASE_DEVELOPMENT_SERVER;

  /** @type {import('next').NextConfig} */
  const config = {
    output: isDev ? undefined : "export",
    distDir: isDev ? ".next" : "dist",
    outputFileTracingRoot: __dirname,
    trailingSlash: true,
    reactStrictMode: true,
    images: {
      unoptimized: true
    },
    webpack(webpackConfig) {
      webpackConfig.resolve.alias = {
        ...(webpackConfig.resolve.alias || {}),
        "@languages": languagesDir
      };
      return webpackConfig;
    }
  };

  if (isDev) {
    config.rewrites = async () => [
      { source: "/api/:path*", destination: "http://localhost:23333/api/:path*" },
      { source: "/upload_files/:path*", destination: "http://localhost:23333/upload_files/:path*" },
      { source: "/socket.io/:path*", destination: "http://localhost:23333/socket.io/:path*" },
      { source: "/upload-new/:path*", destination: "http://localhost:23333/upload-new/:path*" },
      { source: "/upload-piece/:path*", destination: "http://localhost:23333/upload-piece/:path*" },
      { source: "/download/:path*", destination: "http://localhost:23333/download/:path*" }
    ];
  }

  return config;
}
