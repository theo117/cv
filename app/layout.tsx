import type { Metadata, Viewport } from "next";
import ChatWidget from "@/components/ai-assistant/ChatWidget";
import { isAssistantEnabled } from "@/lib/ai/config";
import "./globals.css";

const assistantEnabled = isAssistantEnabled(process.env.NEXT_PUBLIC_AI_ASSISTANT_ENABLED, process.env.NODE_ENV);

export const metadata: Metadata = {
  metadataBase: new URL("https://cv.teodordev.co.za"),
  title: "Theodore Nelson — Junior Software Developer",
  description:
    "Junior software developer in Pretoria with an NQF Level 6 Diploma in Systems Development, an internship at Pinnacle ICT and independent Java and full-stack projects.",
  keywords: [
    "Theodore Nelson",
    "Java Developer",
    "Spring Boot Developer",
    "Full Stack Developer",
    "Pretoria Software Developer",
  ],
  authors: [{ name: "Theodore Nelson" }],
  openGraph: {
    title: "Theodore Nelson — Junior Software Developer",
    description: "Junior software developer in Pretoria with IT support experience and independent Java and full-stack projects.",
    url: "https://cv.teodordev.co.za/",
    siteName: "Theodore Nelson",
    images: [
      {
        url: "/images/social-preview-20260927.jpg?v=green-v2",
        width: 1200,
        height: 630,
        type: "image/jpeg",
        alt: "Theodore Nelson — Junior Software Developer",
      },
    ],
    locale: "en_ZA",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Theodore Nelson — Junior Software Developer",
    description: "Junior software developer in Pretoria with IT support experience and independent Java and full-stack projects.",
    images: [
      {
        url: "/images/social-preview-20260927.jpg?v=green-v2",
        alt: "Theodore Nelson — Junior Software Developer",
      },
    ],
  },
  alternates: { canonical: "/" },
  icons: { icon: "/favicon-v2.svg", apple: "/apple-touch-icon-v2.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#080c0f" },
    { media: "(prefers-color-scheme: dark)", color: "#080c0f" },
  ],
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-ZA">
      <head>
        <link rel="preload" href="/fonts/geist-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body>
        {children}
        {assistantEnabled && <ChatWidget />}
      </body>
    </html>
  );
}
