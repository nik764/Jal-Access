import type { Metadata, Viewport } from "next";
import Script from "next/script";
import {LocaleProvider} from "@/components/LocaleProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Jal Access",
  description: "Smart Water Access for Every Farmer",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = { themeColor: "#16854b" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="hi">
      <body><LocaleProvider>{children}</LocaleProvider><Script id="jal-sw" strategy="afterInteractive">{`if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(error => console.error("Service worker registration failed", error))`}</Script></body>
    </html>
  );
}
