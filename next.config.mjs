import withBundleAnalyzer from "@next/bundle-analyzer"
import { env } from "./env.mjs"

/**
 * @type {import('next').NextConfig}
 */
let config = {
  output: 'standalone',
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '8000',
        pathname: '/storage/**',
      },
      {
        protocol: 'https',
        hostname: 'api.joblumin.com',
        pathname: '/storage/**',
      },
      {
        protocol: 'https',
        hostname: 'www.joblumin.com',
        pathname: '/images/**',
      },
      {
        protocol: 'https',
        hostname: 'joblumin.com',
        pathname: '/images/**',
      },
      {
        protocol: 'https',
        hostname: '*.amazonaws.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'via.placeholder.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'randomuser.me',
        pathname: '/**',
      },
    ],
  },
  reactStrictMode: true,
  logging: {
    fetches: {
      fullUrl: true,
    },
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  rewrites() {
    return [
      { source: "/healthz", destination: "/api/health" },
      { source: "/api/healthz", destination: "/api/health" },
      { source: "/health", destination: "/api/health" },
      { source: "/ping", destination: "/api/health" },
    ]
  },
  async redirects() {
    return [
      {
        // 301 redirect: /user/jobs/:jobId/:jobSlug → /jobs/:jobId/:jobSlug
        source: '/user/jobs/:jobId/:jobSlug',
        destination: '/jobs/:jobId/:jobSlug',
        permanent: true,
      },
      {
        // 301 redirect: /user/jobs/:jobId → /jobs/:jobId
        source: '/user/jobs/:jobId',
        destination: '/jobs/:jobId',
        permanent: true,
      },
    ]
  },
}

// Apply bundle analyzer only if enabled
if (env.ANALYZE) {
  config = withBundleAnalyzer({ enabled: true })(config)
}

export default config
