import "@fontsource-variable/bricolage-grotesque/opsz.css";
import "@fontsource-variable/figtree/wght.css";
import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ThemeApplier } from "@/components/ThemeApplier";
import { OfflineReady } from "@/components/Offline";
import { SheetSwipe } from "@/components/SheetSwipe";
import { THEME_BOOT } from "@/lib/theme";

export const metadata: Metadata = {
  title: "GIDDIT",
  description: "Build workouts, log every set, and look back on every day you trained.",
  applicationName: "GIDDIT",
  appleWebApp: { capable: true, title: "GIDDIT", statusBarStyle: "default" },
  icons: { icon: [{ url: "/icon-192.png", type: "image/png" }], apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#0B0D0F",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-catlook="b" data-partlook="b" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
      </head>
      <body>
        <ThemeApplier />
        <OfflineReady />
        <SheetSwipe />
        <div className="app">{children}</div>
      </body>
    </html>
  );
}
