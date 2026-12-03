import type { Metadata } from "next";
import { Inter, Lora } from "next/font/google";
import "./globals.css";
import NavbarServer from "@/components/NavbarServer";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Suspense } from "react";
import { Analytics } from "@vercel/analytics/next";
import AnalyticsTracker from "@/components/AnalyticsTracker";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const lora = Lora({
  variable: "--font-lora",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Booklu - Telugu Readers Community",
  description: "A Book Community for Telugu Readers",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${lora.variable} antialiased`}
    >
      <body className="font-inter min-h-screen flex flex-col bg-background text-foreground">
        <Suspense fallback={<Navbar user={null} profile={null} />}>
          <NavbarServer />
        </Suspense>
        {children}
        <Footer />
        <Analytics />
        <AnalyticsTracker />
      </body>
    </html>
  );
}
