import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_GOOGLE_MAPS_KEY: process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY || "AIzaSyA_iuXcnTYRwre6wlxuk1BSrfOxrueOczs",
  },
  poweredByHeader: false,
  experimental: {
    staleTimes: {
      dynamic: 0,
      static: 30,
    },
  },
  async redirects() {
    return [
      // Match these before the host redirect so old apex URLs need only one hop.
      {
        source: "/index.html",
        destination: "https://www.mukundmgmrealty.com/",
        permanent: true,
      },
      {
        source: "/mukund-sadan.html",
        destination: "https://www.mukundmgmrealty.com/mukund-sadan",
        permanent: true,
      },
      {
        source: "/favicon.ico",
        destination: "https://www.mukundmgmrealty.com/icon.png",
        permanent: true,
      },
      {
        source: "/gokuldham.html",
        destination: "https://www.mukundmgmrealty.com/gokuldham",
        permanent: true,
      },
      ...[1, 2, 3, 4, 5].map((number) => ({
        source: "/sitemap" + number + ".xml",
        destination: "https://www.mukundmgmrealty.com/sitemap.xml",
        permanent: true,
      })),
      {
        source: "/disclaimers",
        destination: "/privacy-policy",
        permanent: false,
      },
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "mukundmgmrealty.com",
          },
        ],
        destination: "https://www.mukundmgmrealty.com/:path*",
        permanent: true,
      },
    ];
  },
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75, 80, 85],
    minimumCacheTTL: 86400,
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "storage.googleapis.com",
      },
      {
        protocol: "https",
        hostname: "firebasestorage.googleapis.com",
      },
      {
        protocol: "https",
        hostname: "placehold.co",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Strict-Transport-Security",
            value: "max-age=2592000",
          },
          {
            key: "Content-Security-Policy",
            value: "base-uri 'self'; object-src 'none'; frame-ancestors 'self'; upgrade-insecure-requests",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
      {
        source: "/images/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/landingPage/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/icons/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
};

export default nextConfig;

