import { Barlow, Barlow_Semi_Condensed } from "next/font/google";

// Barlow: designed after road signs and number plates. Regular width for text,
// semi-condensed for headings and prices (see the .font-barlow rules in globals.css).
export const barlow = Barlow({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const barlowSemiCondensed = Barlow_Semi_Condensed({
  variable: "--font-barlow-condensed",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

/** Put on a page's outer element to switch that page to Barlow. */
export const barlowClass = `${barlow.variable} ${barlowSemiCondensed.variable} font-barlow`;
