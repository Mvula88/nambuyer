import { Figtree } from "next/font/google";

// Figtree: a friendly, rounded sans used for text, headings and prices alike.
export const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

/** Set on <body> in the root layout. */
export const fontClass = `${figtree.variable} font-main`;
