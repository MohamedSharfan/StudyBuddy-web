import type { Metadata, Viewport } from "next";
import { Amiri, Inter, Noto_Sans_Math, Noto_Sans_Tamil, Plus_Jakarta_Sans } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { VisitTracker } from "@/components/VisitTracker";
import { ReviewPrompt } from "@/components/reviews/ReviewPrompt";
import { SITE_URL } from "@/lib/seo";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });
const tamil = Noto_Sans_Tamil({ subsets: ["tamil"], variable: "--font-tamil", weight: ["400", "600", "700"], display: "swap" });
// Reading font for lesson notes: made for screens, clear at small sizes and with clear bold. Only downloaded on notes pages.
const inter = Inter({ subsets: ["latin"], variable: "--font-read", display: "swap", preload: false });
// Arabic is only used inside lesson notes, so it is not preloaded on every page.
const amiri = Amiri({ subsets: ["arabic"], variable: "--font-amiri", weight: ["400", "700"], display: "swap", preload: false });
// Maths symbols (√ π θ ∠ △ ∥ ≤ ⇒ ∩ …) for Mathematics pages. Only downloaded when a page shows such a symbol.
const math = Noto_Sans_Math({ subsets: ["math"], variable: "--font-math", weight: "400", display: "swap", preload: false, adjustFontFallback: false });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "O/L Islam, History, Maths & Science Past Papers, Notes & Quizzes | StudyBuddy", template: "%s · StudyBuddy" },
  description:
    "Free Sri Lankan O/L Islam, History, Mathematics and Science past papers, notes, flashcards, quizzes and map-marking practice for Grade 10 and 11. Practise chapter by chapter with StudyBuddy.",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/studybuddy-icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/studybuddy-icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "StudyBuddy",
    title: "O/L Islam, History, Maths & Science Past Papers, Notes & Quizzes | StudyBuddy",
    description: "Free Sri Lankan O/L Islam, History, Mathematics and Science study resources for Grade 10 and 11.",
    url: SITE_URL,
    locale: "en_LK",
    images: ["/studybuddy-logo.jpg"],
  },
  twitter: {
    card: "summary_large_image",
    title: "O/L Islam, History, Maths & Science Past Papers, Notes & Quizzes | StudyBuddy",
    description: "Free Sri Lankan O/L Islam, History, Mathematics and Science study resources for Grade 10 and 11.",
    images: ["/studybuddy-logo.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#120a26",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${jakarta.variable} ${inter.variable} ${tamil.variable} ${amiri.variable} ${math.variable}`}>
      <body>
        {children}
        <VisitTracker />
        <ReviewPrompt />
        <Analytics />
      </body>
    </html>
  );
}
