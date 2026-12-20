import "@omelora/sunrise/forms.css";
import type { Metadata } from "next";
import { Inter, Sora } from "next/font/google";
import "@omelora/sunrise/sunrise.css";
import "./globals.css";

// Same font setup as Bridge. Sunrise reads --font-inter.
const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-inter" });

const sora = Sora({ subsets: ["latin"], variable: "--font-sora", display: "swap" });

export const metadata: Metadata = {
  title: "Omelora Fundraise",
  description:
    "Fundraise with your club for Omelora's projects.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${sora.variable}`}>
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
