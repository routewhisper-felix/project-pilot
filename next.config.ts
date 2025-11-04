import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Externalize cheerio to avoid bundling issues in Next.js 16
  // In Next.js 16, serverComponentsExternalPackages has been moved to serverExternalPackages
  serverExternalPackages: ['cheerio'],
  // Set Turbopack root to avoid lockfile warnings
  turbopack: {
    root: process.cwd(),
  },
}

export default nextConfig
