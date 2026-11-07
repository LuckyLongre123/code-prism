import type { Metadata } from "next";
import NextTopLoader from "nextjs-toploader";
import "./globals.css";
import { ClickEffect } from "@/components/ui/ClickEffect";
import { CustomCursorEngine } from "@/components/ui/CustomCursorEngine";
import { Footer } from "@/components/footer/Footer";

export const metadata: Metadata = {
  title: "AlgoTrace — Interactive Linked List Visualizer",
  description:
    "Web-based interactive Linked List visualizer and time-travel debugger",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className="dark h-full antialiased font-sans"
      suppressHydrationWarning
    >
      <body className="min-h-full w-full max-w-full overflow-x-hidden flex flex-col bg-background text-foreground font-sans">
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
