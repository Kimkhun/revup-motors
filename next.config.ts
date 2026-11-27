import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Let the dev server answer requests that arrive through a tunnel (ngrok / cloudflared),
  // which is how Telegram reaches this app running on your laptop.
  allowedDevOrigins: [
    "*.ngrok-free.app",
    "*.ngrok-free.dev",
    "*.ngrok.app",
    "*.ngrok.io",
    "*.trycloudflare.com",
  ],
  // Hide the Next.js dev badge: it overlaps the bottom button inside Telegram.
  devIndicators: false,
  // Tailwind CSS v4 via its Turbopack loader
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
