import type { Metadata } from "next";

/** Picture shown when a NamBuyer link is shared on WhatsApp, Facebook, etc. */
export const shareImage = { url: "/hero/golf-r-damaged-v2.jpg", width: 1944, height: 860 };

/**
 * Title, description, canonical link and share preview for a public page.
 * `shareTitle` is the shorter title used on the preview card (defaults to `title`).
 */
export function pageMetadata({
  title,
  description,
  path,
  shareTitle = title,
}: {
  title: string;
  description: string;
  path: string;
  shareTitle?: string;
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: shareTitle,
      description,
      url: path,
      siteName: "NamBuyer",
      type: "website",
      images: [shareImage],
    },
    twitter: { card: "summary_large_image", title: shareTitle, description, images: [shareImage.url] },
  };
}
