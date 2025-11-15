/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    reactCompiler: true
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'models.readyplayer.me' },
      { protocol: 'https', hostname: 'cdn.readyplayer.me' },
      { protocol: 'https', hostname: 'images.unsplash.com' }
    ]
  }
};

export default nextConfig;
