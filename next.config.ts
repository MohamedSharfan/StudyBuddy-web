import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Chapter JSON is read from disk at request time (so locked content never ships to the browser).
  outputFileTracingIncludes: {
    "/**": ["./generated/chapters/**/*.json", "./generated/map-guides/*.json", "./generated/pictures/*.json", "./content/**/Questions_To_Verify.md"],
  },
  // Study pictures and icons in public/ change rarely. Phones keep them for a day (and may show the saved copy
  // for a week while checking for a new one) instead of asking the server again on every visit.
  // Tamil used to list Grade 10 and 11 (textbook lessons 1–9, literature 10–18). Literature is now one section (22):
  // Grade 10 lessons 10–18 are its lessons 1–9, Grade 11's are 10–18. The textbook lessons are taught in the
  // Grammar and Writing sections, so their old links open the subject.
  async redirects() {
    return [10, 11].flatMap((grade) =>
      Array.from({ length: 18 }, (_, i) => i + 1).map((n) => ({
        source: `/learn/tamil-ol/${grade}/${n}/:tab*`,
        destination: n >= 10 ? `/learn/tamil-ol/22/${n - 9 + (grade === 11 ? 9 : 0)}/:tab*` : "/subjects/tamil-ol",
        permanent: true,
      })),
    );
  },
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
