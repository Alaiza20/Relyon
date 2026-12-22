import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // next/image only optimizes pictures from servers we list here.
    // All our uploaded images (product photos, the business logo) are
    // stored on Cloudinary, so we allow Cloudinary's image server only.
    // Note: "/**" allows any Cloudinary account's images; this can be
    // narrowed later to "/<our-cloud-name>/**".
    remotePatterns: [
      {

//            protocol: only secure https links.
// hostname: the only website allowed.
// pathname: "/**": any picture path on that website.
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
    ],
  },

  experimental: {
    serverActions: {
      // Server Actions accept at most 1 MB by default. Product images
      // may be up to 3 MB (MAX_UPLOAD_BYTES in lib/constants/images.ts),
      // plus a little extra for the form data around the file. 4 MB
      // leaves room for that and still stays under Vercel's 4.5 MB
      // request limit.
      bodySizeLimit: "4mb",
    },
  },
};

export default nextConfig;
