import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  serverExternalPackages: ['puppeteer', 'puppeteer-core', 'md-to-pdf'],
  experimental: {
    serverComponentsExternalPackages: ['puppeteer', 'puppeteer-core', 'md-to-pdf'],
  },
}

export default nextConfig
