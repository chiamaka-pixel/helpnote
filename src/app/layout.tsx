import type { Metadata } from "next";
import localFont from "next/font/local";
import { appearanceScript, defaultTheme } from "@/lib/appearance";
import "./globals.css";
import "@/components/ui/primitives.css";
import "@/components/workspace/luminous.css";

const geist = localFont({ src: "./fonts/Geist-Variable.woff2", variable: "--font-geist", weight: "100 900", display: "swap" });

export const metadata: Metadata = {
  title: "HelpNote",
  description: "A private productivity workspace.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`h-full antialiased ${geist.variable}`} data-theme={defaultTheme} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: appearanceScript }} />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
