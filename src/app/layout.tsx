import type { Metadata } from "next";
import { Inter, DM_Sans, Sora } from "next/font/google";
import "./globals.css";

// Same font setup as Bridge. Sunrise reads --font-inter.
const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-inter" });
// Marketing fonts, so the sign-in and portal match omelora.org: DM Sans headings, Sora body.
const dmSans = DM_Sans({ subsets: ["latin"], display: "swap", variable: "--font-dm-sans" });
const sora = Sora({ subsets: ["latin"], display: "swap", variable: "--font-sora" });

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
    <html lang="en" className={`${inter.variable} ${dmSans.variable} ${sora.variable}`}>
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
