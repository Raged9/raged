/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [
      {
        source: "/contact",
        destination: "/portfolio",
        permanent: true,
      },
      {
        source: "/portofolio",
        destination: "/portfolio",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
