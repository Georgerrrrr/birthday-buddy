import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Birthday Buddy",
    short_name: "Birthdays",
    description: "Never forget a loved one's birthday. Reminders, gift ideas and wishes.",
    start_url: "/dashboard?source=app",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fffaf3",
    theme_color: "#e84a5f",
    categories: ["lifestyle", "productivity", "social"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Add a birthday", short_name: "Add", url: "/dashboard#add", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Reminder settings", short_name: "Settings", url: "/settings", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
