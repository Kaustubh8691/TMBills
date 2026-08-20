import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Providers from "@/components/Providers";
import { Navbar } from "@/components/Navbar";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "OrderFlow",
  description: "Multi-Store Order Management System",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body
        className="page-bg min-h-full text-slate-900 antialiased"
        suppressHydrationWarning
      >
        <Providers>
          <Navbar />
          <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</div>
        </Providers>
      </body>
    </html>
  );
}
