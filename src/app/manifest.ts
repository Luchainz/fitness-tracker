import type { MetadataRoute } from "next";

// Lets people add GIDDIT to their phone's home screen and open it full screen.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "GIDDIT",
    short_name: "GIDDIT",
    description: "Build workouts, log every set, and look back on every day you trained.",
    start_url: "/",
    display: "standalone",
    background_color: "#0B0D0F",
    theme_color: "#0B0D0F",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
