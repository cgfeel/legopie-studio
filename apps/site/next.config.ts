import path from "node:path"
import { fileURLToPath } from "node:url"

import type { NextConfig } from "next"

const appRoot = path.dirname(fileURLToPath(import.meta.url))
const workspaceRoot = path.resolve(appRoot, "../..")

const nextConfig: NextConfig = {
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  images: {
    unoptimized: true,
  },
  output: "standalone",
  // Keep one tracing root for the pnpm workspace so shared packages and their
  // dependencies are included in the standalone payload.
  outputFileTracingRoot: workspaceRoot,
  reactStrictMode: true,
  transpilePackages: ["@legopie/core", "@legopie/providers", "@legopie/ui"],
}

export default nextConfig
