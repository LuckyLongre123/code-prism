import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import NextTopLoader from "nextjs-toploader";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jetbrains-mono",
});
import { ClickEffect } from "@/components/ui/ClickEffect";
import { CustomCursorEngine } from "@/components/ui/CustomCursorEngine";
import { Footer } from "@/components/footer/Footer";
import {
  buildSiteSoftwareJsonLd,
  getSiteUrl,
  serializeJsonLd,
} from "@/lib/seo/metadata";

const siteUrl = getSiteUrl();
const defaultTitle = "CodePrism - The Premium Visual DSA Platform";
const defaultDescription =
  "CodePrism - The Premium Visual DSA Platform. Step through Data Structures & Algorithms visually with an interactive graph canvas, live pointer & HashMap tracking, call-stack timeline, and sandboxed Web Worker execution.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: defaultTitle,
    template: "%s | CodePrism",
  },
  description: defaultDescription,
  applicationName: "CodePrism",
  keywords: [
    "DSA",
    "LeetCode visualizer",
    "algorithm tracker",
    "time-travel debugger",
    "linked list visualizer",
    "data structures and algorithms",
    "coding interview",
    "pointer visualization",
    "CodePrism",
    "Next.js",
  ],
  authors: [{ name: "CodePrism", url: siteUrl }],
  creator: "CodePrism",
  publisher: "CodePrism",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: "CodePrism",
    title: defaultTitle,
    description: defaultDescription,
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "CodePrism - The Premium Visual DSA Platform",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: defaultDescription,
    images: ["/opengraph-image"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const siteJsonLd = buildSiteSoftwareJsonLd(siteUrl);

  return (
    <html
      lang="en"
      className={`dark h-full antialiased font-sans ${inter.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-full w-full max-w-full overflow-x-hidden flex flex-col bg-background text-foreground font-sans">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(siteJsonLd),
          }}
        />
        <NextTopLoader
          color="#00B8A3"
          initialPosition={0.08}
          crawlSpeed={200}
          height={3}
          crawl={true}
          showSpinner={false}
          easing="ease"
          speed={200}
          shadow="0 0 10px #00B8A3,0 0 5px #00B8A3"
          zIndex={99999}
        />
        <ClickEffect />
        <CustomCursorEngine />
        {children}
        <Footer />
      </body>
    </html>
  );
}
