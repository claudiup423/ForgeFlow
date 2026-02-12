/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@forgeflow/schemas'],

  webpack: (config, { isServer }) => {
    // Handle three.js and related packages in the client bundle
    if (!isServer) {
      config.resolve.alias = {
        ...config.resolve.alias,
      };

      // Ensure three.js modules are properly resolved
      config.module.rules.push({
        test: /\.mjs$/,
        include: /node_modules/,
        type: 'javascript/auto',
        resolve: {
          fullySpecified: false,
        },
      });
    }

    // Exclude three.js from server-side bundling to avoid SSR issues
    if (isServer) {
      config.externals = config.externals || [];
      config.externals.push({
        three: 'commonjs three',
      });
    }

    return config;
  },

  // Production optimizations
  reactStrictMode: true,
  poweredByHeader: false,

  // Image optimization configuration
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.forgeflow.dev',
      },
    ],
  },

  // Headers for security
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
