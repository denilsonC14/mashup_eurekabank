/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return [
      {
        source: '/api/soap/:path*',
        destination: 'http://10.40.15.168:8080/eureka-bank/services/:path*',
      },
    ];
  },
}

module.exports = nextConfig
