import type { Metadata } from "next";
import localFont from "next/font/local";
import { appearanceScript, defaultTheme } from "@/lib/appearance";
import "./globals.css";
import "@/components/ui/primitives.css";
import "@/components/workspace/auth-surface.css";

const dmSans = localFont({ src: "./fonts/DM-Sans-Latin.woff2", variable: "--font-dm-sans", weight: "100 1000", display: "swap" });
const dmMono = localFont({
  src: [
    { path: "./fonts/DM-Mono-Latin-400.woff2", weight: "400" },
    { path: "./fonts/DM-Mono-Latin-500.woff2", weight: "500" },
  ],
  variable: "--font-dm-mono",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "HelpNote",
  description: "A private productivity workspace.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`h-full antialiased ${dmSans.variable} ${dmMono.variable}`} data-theme={defaultTheme} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: appearanceScript }} />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
