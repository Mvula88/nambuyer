import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import FirstTouchTracker from "@/components/FirstTouchTracker";
import MetaPixel from "@/components/MetaPixel";
import RecoveryRedirect from "@/components/RecoveryRedirect";
import { siteUrl } from "@/lib/utils";
import { shareImage } from "@/lib/seo";
import { barlowClass } from "@/lib/fonts";
import { Toaster } from "sonner";

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "NamBuyer - Bargain & Damaged Cars in Namibia",
  description:
    "Buy and sell cars below market price in Namibia. Urgent sales, accident-damaged cars and write-offs. Make offers, bid and chat with sellers on NamBuyer.",
  // Default share preview (WhatsApp, Facebook) for pages that don't set their own.
  openGraph: {
    title: "NamBuyer - Bargain & Damaged Cars in Namibia",
    description: "Buy and sell cars below market price in Namibia. Make an offer, agree a price, done.",
    siteName: "NamBuyer",
    type: "website",
    images: [shareImage],
  },
  twitter: { card: "summary_large_image", images: [shareImage.url] },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-L2242ZZYJD"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-L2242ZZYJD');
          `}
        </Script>
      </head>
      <body
        className={`${barlowClass} ${geistMono.variable} antialiased`}
      >
        <FirstTouchTracker />
        <MetaPixel />
        <RecoveryRedirect />
        {children}
        <Toaster position="top-center" richColors closeButton toastOptions={{ className: barlowClass }} />
      </body>
    </html>
  );
}
