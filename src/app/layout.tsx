import type { Metadata } from "next";
import { Mukta, Yatra_One } from "next/font/google";
import "./globals.css";

// Shared by the homepage and /table so both use the same self-hosted lettering.
const display = Yatra_One({ weight: "400", subsets: ["latin", "devanagari"], variable: "--font-display" });
const body = Mukta({ weight: ["400", "600"], subsets: ["latin", "devanagari"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "Ishaan Potle",
  description: "An interactive table of machine learning, C++, research, music, and the world I follow.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
