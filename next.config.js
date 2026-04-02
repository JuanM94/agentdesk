/** @type {import('next').NextConfig} */
const isProd = process.env.NODE_ENV === 'production'
const nextConfig = {
  ...(process.env.STATIC_EXPORT ? { output: 'export', basePath: '/agentdesk' } : {}),
  images: { unoptimized: true },
}
module.exports = nextConfig
