import type { Metadata, Viewport } from "next";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/space-grotesk/600.css";
import "@fontsource/space-grotesk/700.css";
import "./globals.css";
import { ThemeApplier } from "@/components/ThemeApplier";
import { THEME_BOOT } from "@/lib/theme";

export const metadata: Metadata = {
  title: "GIDDIT",
  description: "Build workouts, log every set, and look back on every day you trained.",
  applicationName: "GIDDIT",
  appleWebApp: { capable: true, title: "GIDDIT", statusBarStyle: "black-translucent" },
  icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#0A0C0A",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
      </head>
      <body>
        <ThemeApplier />
        <div className="app">{children}</div>
      </body>
    </html>
  );
}
