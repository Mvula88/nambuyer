"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import SoldPageLink from "./SoldPageLink";
import { usePartsLive } from "@/lib/usePartsLive";
import { createClient } from "@/lib/supabase-client";

type FooterLink = { label: string; href: string; external?: boolean };

const columns: { title: string; links: FooterLink[] }[] = [
  {
    title: "Buy",
    links: [
      { label: "Browse cars", href: "/cars" },
      { label: "Below market deals", href: "/cars?deals=1" },
      { label: "Accident-damaged cars", href: "/cars?type=damaged" },
      { label: "Non-runners", href: "/cars?type=mechanical" },
      { label: "Auctions", href: "/cars?sale=auction" },
    ],
  },
  {
    title: "Sell",
    links: [
      { label: "Sell your car", href: "/sell" },
      { label: "Scrap your car", href: "/sell" },
      { label: "How it works", href: "/how-it-works" },
    ],
  },
  {
    title: "Help",
    links: [
      { label: "Questions", href: "/#help" },
      { label: "Safety tips", href: "/safety" },
      { label: "About us", href: "/about" },
    ],
  },
  {
    title: "Popular makes",
    links: [
      { label: "Toyota", href: "/make/toyota" },
      { label: "Volkswagen", href: "/make/volkswagen" },
      { label: "Mercedes-Benz", href: "/make/mercedes-benz" },
      { label: "Nissan", href: "/make/nissan" },
      { label: "Ford", href: "/make/ford" },
    ],
  },
  {
    title: "Towns",
    links: [
      { label: "Windhoek", href: "/town/windhoek" },
      { label: "Oshakati", href: "/town/oshakati" },
      { label: "Walvis Bay", href: "/town/walvis-bay" },
      { label: "Swakopmund", href: "/town/swakopmund" },
      { label: "Rundu", href: "/town/rundu" },
    ],
  },
];

const contact: FooterLink[] = [
  { label: "WhatsApp 083 673 0154", href: "https://wa.me/264836730154", external: true },
  { label: "info@nambuyer.com", href: "mailto:info@nambuyer.com", external: true },
  { label: "Facebook", href: "https://www.facebook.com/profile.php?id=100063598640071", external: true },
];

// Extra vertical padding on phones gives each link a comfortable tap area
const linkClass = "inline-block py-1 md:py-0 text-[14px] text-stone-600 hover:text-ink transition-colors";

function FooterAnchor({ link }: { link: FooterLink }) {
  return link.external ? (
    <a href={link.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
      {link.label}
    </a>
  ) : (
    <Link href={link.href} className={linkClass}>
      {link.label}
    </Link>
  );
}

/** True once we know there is a session. Reads the stored session only, no network call. */
function useSignedIn() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => setSignedIn(!!session));
    return () => sub.subscription.unsubscribe();
  }, []);
  return signedIn;
}

const slimLinks: FooterLink[] = [
  { label: "Safety tips", href: "/safety" },
  { label: "WhatsApp help", href: "https://wa.me/264836730154", external: true },
  { label: "info@nambuyer.com", href: "mailto:info@nambuyer.com", external: true },
  { label: "Terms", href: "/terms" },
  { label: "Privacy", href: "/privacy" },
];

/** Signed-in users are using the app, not being sold on it: no marketing or SEO links. */
function SlimFooter() {
  return (
    <footer className="bg-stone-50 border-t border-stone-200">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] flex flex-col md:flex-row md:items-center md:justify-between gap-3 text-xs text-stone-500">
        <p>&copy; {new Date().getFullYear()} NamBuyer &middot; We connect buyers and sellers and don&apos;t own or guarantee the cars listed.</p>
        <ul className="flex flex-wrap gap-x-5 gap-y-1">
          {slimLinks.map((l) => (
            <li key={l.label}>
              {l.external ? (
                <a href={l.href} target="_blank" rel="noopener noreferrer" className="inline-block py-1.5 md:py-0 hover:text-ink">
                  {l.label}
                </a>
              ) : (
                <Link href={l.href} className="inline-block py-1.5 md:py-0 hover:text-ink">
                  {l.label}
                </Link>
              )}
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}

// The full footer is what the server renders, so search engines and signed-out
// visitors always get it; signed-in users switch to the slim one after load.
export default function Footer() {
  const signedIn = useSignedIn();
  if (signedIn) return <SlimFooter />;
  return (
    <footer className="bg-stone-50 border-t border-stone-200">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 pt-10 md:pt-14 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        <div className="lg:flex lg:gap-16">
          {/* Brand and contact */}
          <div className="lg:w-[260px] lg:shrink-0">
            <Link href="/" aria-label="NamBuyer home" className="inline-block">
              <img src="/logo.svg" alt="NamBuyer" className="h-10 w-auto" />
            </Link>
            <p className="mt-3 max-w-[260px] text-[14px] leading-relaxed text-stone-600">
              Buy and sell cars in Namibia, in any condition.
            </p>
            <ul className="mt-4 flex flex-wrap gap-x-5 lg:block lg:space-y-2">
              {contact.map((l) => (
                <li key={l.label}>
                  <FooterAnchor link={l} />
                </li>
              ))}
            </ul>
          </div>

          {/* Link columns */}
          <div className="mt-10 lg:mt-0 flex-1 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-6 gap-y-8">
            {columns.map((col) => (
              <div
                key={col.title}
                className={`min-w-0 ${col.title === "Help" ? "col-span-2 sm:col-span-1 order-last lg:order-none" : ""}`}
              >
                <h3 className="text-[13px] font-semibold text-ink">{col.title}</h3>
                <ul
                  className={`mt-3 ${col.title === "Help" ? "flex flex-wrap gap-x-6 sm:block" : ""} space-y-1 md:space-y-2.5`}
                >
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <FooterAnchor link={l} />
                    </li>
                  ))}
                  {col.title === "Buy" && <PartsFooterLink className={linkClass} />}
                  {col.title === "Sell" && <SoldPageLink className={linkClass} />}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-10 md:mt-14 pt-5 border-t border-stone-200 flex flex-col md:flex-row md:items-center md:justify-between gap-2 text-[13px] text-stone-500">
          <p>
            &copy; {new Date().getFullYear()} NamBuyer &middot; We connect buyers and sellers and don&apos;t own or
            guarantee the cars listed.
          </p>
          <div className="flex gap-5">
            <Link href="/terms" className="py-1.5 md:py-0 hover:text-ink">
              Terms
            </Link>
            <Link href="/privacy" className="py-1.5 md:py-0 hover:text-ink">
              Privacy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}


/** Footer link to the Parts page, once it has enough listings. */
function PartsFooterLink({ className }: { className?: string }) {
  const live = usePartsLive();
  if (!live) return null;
  return (
    <li>
      <Link href="/parts" className={className}>
        Car parts & stripping cars
      </Link>
    </li>
  );
}
