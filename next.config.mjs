/** @type {import('next').NextConfig} */
const nextConfig = {
  // Vercel Blob images will be allowed here in Stage 5
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
      },
    ],
  },
};

export default nextConfig;
