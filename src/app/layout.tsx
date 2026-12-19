import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/inter";
import "./globals.css";

export const metadata: Metadata = {
  title: "DISASTERSHIELD — Intelligent Disaster Management Ecosystem",
  description:
    "DISASTERSHIELD connects citizens, field officials and disaster-management authorities through one intelligent emergency-response platform. Prepared for Disasters. Connected for Response.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-canvas text-navy antialiased">{children}</body>
    </html>
  );
}
