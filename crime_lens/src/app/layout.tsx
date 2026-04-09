import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import React from "react";
import ChatBot from "@/components/ChatBot";
import Navbar from "../../components/Navbar";
import Providers from "./providers";

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'AwazUthao',
  description: 'Secure and safe reporting system'
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body suppressHydrationWarning className={inter.className}>
        <Providers>
          <div className="relative min-h-screen bg-background selection:bg-primary/10">
            {/* gradient background */}
            <div className="fixed inset-0 -z-10 min-h-screen pointer-events-none">
              <div className="absolute inset-0 h-full bg-[radial-gradient(900px_600px_at_15%_10%,rgba(99,102,241,0.10),transparent_60%)]" />
              <div className="absolute inset-0 h-full bg-[radial-gradient(700px_500px_at_85%_20%,rgba(56,189,248,0.08),transparent_65%)]" />
              <div className="absolute inset-0 h-full bg-[conic-gradient(from_180deg_at_50%_10%,rgba(255,255,255,0.04),transparent_45%_85%,rgba(255,255,255,0.04))]" />
            </div>
            <Navbar />
            <main className="pt-16">{children}</main>
            <ChatBot />
          </div>
        </Providers>
      </body>
    </html>
  );
}