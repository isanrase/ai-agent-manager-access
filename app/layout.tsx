import type { Metadata } from "next";
import { Poppins } from "next/font/google";

import "./globals.css";

const sans = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://agent.ismaelramirez.com";

const description =
  "Study, then take the free AI Agent Manager certification by CertiProf, created by Ismael Ramírez.";

export const viewport = {
  themeColor: "#05092D",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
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
    <html lang="en-US" className={sans.variable}>
      <body>{children}</body>
    </html>
  );
}
