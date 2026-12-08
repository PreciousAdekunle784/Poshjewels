import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, DM_Sans } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "POSH JEWELS — Jewellery, Watches & Accessories", template: "%s · POSH JEWELS" },
  description: "POSH JEWELS: exquisite jewellery, wristwatches and accessories, built on quality and durability. Your Beauty, Our Pride.",
  openGraph: { siteName: "POSH JEWELS", type: "website", locale: "en_GB" },
};

export const viewport: Viewport = {
  themeColor: "#050404",
  viewportFit: "cover", // lets the bottom navigation respect the device safe area
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={`${cormorant.variable} ${dmSans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
