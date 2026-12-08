import type { Metadata } from "next";
import { Fraunces, Geist } from "next/font/google";

import "./globals.css";

const sans = Geist({
  subsets: ["latin"],
  variable: "--font-sans",
});

const display = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["500", "600", "700"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://agent.ismaelramirez.com";

const description =
  "Follow @xIsmaelRamirez on X to unlock free access to the AI Agent Manager certification by CertiProf, created by Ismael Ramírez.";

export const viewport = {
  themeColor: "#f4f7fb",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Free AI Agent Manager certification",
  description,
  applicationName: "AI Agent Manager",
  authors: [{ name: "Ismael Ramírez", url: "https://x.com/xIsmaelRamirez" }],
  alternates: { canonical: "/" },
  openGraph: {
    title: "Free AI Agent Manager certification",
    description,
    url: "/",
    siteName: "Ismael Ramírez",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Free AI Agent Manager certification",
    description,
    creator: "@xIsmaelRamirez",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable}`}>
      <body>{children}</body>
    </html>
  );
}
