import type { Metadata } from "next";
import Portfolio from "@/components/portfolio";

const shareUrl = "https://cv.teodordev.co.za/share-20260729";
const previewImage =
  "https://cv.teodordev.co.za/images/social-preview-20260927.jpg";

export const metadata: Metadata = {
  title: "Theodore Nelson — Junior Software Developer",
  description: "Junior software developer in Pretoria with IT support experience and independent Java and full-stack projects.",
  alternates: {
    canonical: "https://cv.teodordev.co.za/",
  },
  openGraph: {
    title: "Theodore Nelson — Junior Software Developer",
    description: "Junior software developer in Pretoria with IT support experience and independent Java and full-stack projects.",
    url: shareUrl,
    siteName: "Theodore Nelson",
    images: [
      {
        url: previewImage,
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
        url: previewImage,
        alt: "Theodore Nelson — Junior Software Developer",
      },
    ],
  },
};

export default function SharePage() {
  return <Portfolio />;
}
