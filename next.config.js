const withNextIntl = require('next-intl/plugin')('./i18n/request.ts');

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Handle redirects
  async redirects() {
    return [
      {
        source: '/',
        destination: '/es-CO/chat',
        permanent: true,
      },
      {
        source: '/profile',
        destination: '/es-CO/profile',
        permanent: true,
      }
    ];
  },
  // Set default timezone for next-intl
  env: {
    NEXT_INTL_TIMEZONE: 'America/Bogota',
  },
  // Webpack configuration
  webpack: (config, { isServer }) => {
    // Fixes npm packages that depend on `node:` protocol
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
        dns: 'mock',
        child_process: false,
      };
    }
    return config;
  },
  // Transpile required packages
  transpilePackages: ['@prisma/client', 'bcryptjs'],
  // Disable type checking during build to speed up development
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  }
};

module.exports = withNextIntl(nextConfig);