/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      {
        source: "/sitemap-listings-:page.xml",
        destination: "/sitemap-listings/:page",
      },
    ];
  },
};

export default nextConfig;
