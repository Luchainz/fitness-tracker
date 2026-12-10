import type { MetadataRoute } from "next";

// Lets people add GIDDIT to their phone's home screen and open it full screen.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "GIDDIT",
    short_name: "GIDDIT",
    description: "Build workouts, log every set, and look back on every day you trained.",
    start_url: "/",
    display: "standalone",
    background_color: "#E2E8F0",
    theme_color: "#E2E8F0",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
