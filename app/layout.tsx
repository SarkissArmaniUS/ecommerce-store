import type { Metadata } from "next";
import { Jost } from "next/font/google";
import "./globals.css";

const jost = Jost({
  subsets: ["latin", "cyrillic"],
  variable: "--font-jost",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
      process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  ),
  title: {
    default: "Atelier",
    template: "%s | Atelier",
  },
  description: "Considered clothing and fine jewelry.",
  openGraph: {
    type: "website",
    siteName: "Atelier",
    title: "Atelier",
    description: "Considered clothing and fine jewelry.",
  },
};

export default function RootLayout({
                                     children,
                                   }: Readonly<{ children: React.ReactNode }>) {
  return (
      <html lang="en" className={jost.variable} suppressHydrationWarning>
      <body className="min-h-screen font-sans">{children}</body>
      </html>
  );
}