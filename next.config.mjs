import { fileURLToPath } from 'node:url'

/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {
    root: fileURLToPath(new URL('.', import.meta.url)),
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'res.cloudinary.com' },
    ],
  },
  async rewrites() {
    const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL
    if (!configuredApiUrl && process.env.NODE_ENV === 'production') {
      // Never ship a production build that proxies /api to localhost.
      throw new Error('NEXT_PUBLIC_API_URL must be set for production builds.')
    }
    const apiBaseUrl = (configuredApiUrl || 'http://localhost:8000/api').replace(/\/+$/, '')
    const apiDestination = apiBaseUrl.endsWith('/api') ? apiBaseUrl : `${apiBaseUrl}/api`

    return [
      {
        source: '/api/:path*',
        destination: `${apiDestination}/:path*`,
      },
    ]
  },
}

export default nextConfig
