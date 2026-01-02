import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PartyPot - Weekend Party Order Manager",
  description: "Create events, collect orders, and manage payments all in one place. Perfect for pizza nights, potlucks, and any group gathering.",
  keywords: ["party", "event", "order management", "group orders", "UPI", "pizza night", "potluck"],
  authors: [{ name: "PartyPot Team" }],
  openGraph: {
    title: "PartyPot - Weekend Party Order Manager",
    description: "Create events, collect orders, and manage payments all in one place.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="scroll-smooth">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
