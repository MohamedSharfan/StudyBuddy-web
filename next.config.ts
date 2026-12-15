import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Chapter JSON is read from disk at request time (so locked content never ships to the browser).
  outputFileTracingIncludes: {
    "/api/tamil-textbook/**": ["./content/tamil-ol/textbooks/**/*.webp"],
    "/**": ["./generated/chapters/**/*.json", "./generated/map-guides/*.json", "./generated/pictures/*.json", "./content/**/Questions_To_Verify.md"],
  },
  // Study pictures and icons in public/ change rarely. Phones keep them for a day (and may show the saved copy
  // for a week while checking for a new one) instead of asking the server again on every visit.
  async headers() {
    return [
      {
        source: "/:path*.:ext(webp|png|jpg|jpeg|gif|svg|avif|ico)",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
    ];
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "*.supabase.co" },
    ],
  },
};

export default nextConfig;
