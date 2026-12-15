"use client";

import { Archivo, Poppins } from "next/font/google";

import { ErrorScreen } from "@/components/error-screen";

import "./globals.css";

const sans = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-sans" });
const body = Archivo({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-body" });

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en-US" className={[sans.variable, body.variable].join(" ")}>
      <body>
        <ErrorScreen kind="error" onRetry={() => reset()} />
      </body>
    </html>
  );
}
