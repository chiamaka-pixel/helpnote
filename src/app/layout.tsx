import type { Metadata } from "next";
import { appearanceScript, defaultTheme } from "@/lib/appearance";
import "./globals.css";
import "@/components/ui/primitives.css";

export const metadata: Metadata = {
  title: "HelpNote",
  description: "A private productivity workspace.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased" data-theme={defaultTheme} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: appearanceScript }} />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
