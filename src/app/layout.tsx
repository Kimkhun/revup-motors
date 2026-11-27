import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Geist, Geist_Mono } from "next/font/google";
import { TelegramProvider } from "@/components/telegram-provider";
import { CartProvider } from "@/components/cart-provider";
import { SavedProvider } from "@/components/saved-provider";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "RevUp Motors · Chinese EV & SUV Showroom",
  description: "New and certified used BYD, Xiaomi, Zeekr, Geely, Haval, Tank and more. Order on Telegram or WhatsApp.",
  openGraph: {
    title: "RevUp Motors",
    description: "Chinese EVs, SUVs and pickups. Order in a few taps on Telegram or WhatsApp.",
    images: ["/cars/xiaomi-su7/1.jpg"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0d0e11" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
      <body className="min-h-dvh">
        {/* Telegram Mini App bridge: theme, MainButton, BackButton, haptics, user info */}
        <Script src="https://telegram.org/js/telegram-web-app.js" strategy="beforeInteractive" />
        <TelegramProvider>
          <CartProvider>
            <SavedProvider>{children}</SavedProvider>
          </CartProvider>
        </TelegramProvider>
      </body>
    </html>
  );
}
