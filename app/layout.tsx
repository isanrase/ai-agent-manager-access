import type { Metadata } from "next";
import { Archivo, Poppins } from "next/font/google";

import "./globals.css";

const sans = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
});

const body = Archivo({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body",
});

// Canonical and Open Graph URLs stay on the public invitation, even if
// NEXT_PUBLIC_SITE_URL still names the old host.
const siteUrl = "https://caio.certiprof.com/ai-governance-invitation/";

const title = "AI Governance Professional Certification (AIGPC™) | CertiProf";
const description =
  "Study, then take the CertiProf AI Governance Professional Certification (AIGPC™): AI ethics, risk and accountability. CertiProf is an ANSI Member and an IT Certification Council Member.";

export const viewport = {
  themeColor: "#05092D",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  applicationName: "AI Governance Professional",
  authors: [{ name: "CertiProf", url: "https://certiprof.com" }],
  alternates: { canonical: "https://caio.certiprof.com/ai-governance-invitation" },
  openGraph: {
    title,
    description,
    url: "https://caio.certiprof.com/ai-governance-invitation",
    siteName: "CertiProf",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    site: "@CertiProf",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-US" className={[sans.variable, body.variable].join(" ")}>
      <body>{children}</body>
    </html>
  );
}
