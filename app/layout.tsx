
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://vantor-nu.vercel.app"),

  title: {
    default: "VANTOR | Modern Men's Fashion",
    template: "%s | VANTOR",
  },

  description:
    "Discover VANTOR — modern men's streetwear and everyday fashion. Explore stylish clothing with a premium look at accessible prices.",

  keywords: [
    "VANTOR",
    "men's fashion",
    "men's streetwear",
    "modern men's clothing",
    "men's outfits",
    "Indian fashion",
  ],

  verification: {
    google: "aNa4n5qvOAhrcgcv9T-Lyy499v7vMCn3BKSBK4dYU2A",
  },

  openGraph: {
    title: "VANTOR | Modern Men's Fashion",
    description:
      "Discover modern men's streetwear and everyday fashion at VANTOR.",
    url: "https://vantor-nu.vercel.app",
    siteName: "VANTOR",
    type: "website",
    locale: "en_IN",
  },

  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
