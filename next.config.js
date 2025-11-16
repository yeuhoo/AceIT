/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  transpilePackages: [
    '@radix-ui/react-compose-refs',
    '@radix-ui/react-slot',
    '@radix-ui/react-label'
  ]
};

module.exports = nextConfig; 