import type { Metadata } from "next";
import "./globals.css";
import { ClickEffect } from "@/components/ui/ClickEffect";

export const metadata: Metadata = {
  title: "AlgoTrace — Interactive Linked List Visualizer",
  description: "Web-based interactive Linked List visualizer and time-travel debugger",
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
        <ClickEffect />
        {children}
      </body>
    </html>
  );
}
