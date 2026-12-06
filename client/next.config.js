/** @type {import('next').NextConfig} */
const API = process.env.API_ORIGIN || 'http://localhost:4000';

module.exports = {
  async rewrites() {
    if (process.env.VERCEL) return [];
    // Proxy API + uploads locally so cookies stay same-origin (no CORS headaches).
    return [
      { source: '/api/:path*', destination: `${API}/api/:path*` },
      { source: '/uploads/:path*', destination: `${API}/uploads/:path*` },
    ];
  },
};
