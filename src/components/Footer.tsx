import Link from "next/link";
import SoldPageLink from "./SoldPageLink";

type FooterLink = { label: string; href: string; external?: boolean };

const columns: { title: string; links: FooterLink[] }[] = [
  {
    title: "Buy",
    links: [
      { label: "Browse cars", href: "/cars" },
      { label: "Below market deals", href: "/cars?deals=1" },
      { label: "Accident-damaged cars", href: "/cars?type=damaged" },
      { label: "Cars with mechanical issues", href: "/cars?type=mechanical" },
      { label: "Auctions", href: "/cars?sale=auction" },
    ],
  },
  {
    title: "Sell",
    links: [
      { label: "Sell your car", href: "/sell" },
      { label: "Scrap your car", href: "/sell" },
      { label: "How it works", href: "/how-it-works" },
      { label: "Safety tips", href: "/safety" },
    ],
  },
  {
    title: "NamBuyer",
    links: [
      { label: "About us", href: "/about" },
      { label: "Help", href: "/#help" },
      { label: "WhatsApp +264 81 321 4813", href: "https://wa.me/264813214813", external: true },
      { label: "info@nambuyer.com", href: "mailto:info@nambuyer.com", external: true },
      { label: "Facebook", href: "https://www.facebook.com/profile.php?id=100063598640071", external: true },
    ],
  },
];

const popular: FooterLink[] = [
  { label: "Toyota", href: "/make/toyota" },
  { label: "Volkswagen", href: "/make/volkswagen" },
  { label: "Mercedes-Benz", href: "/make/mercedes-benz" },
  { label: "Nissan", href: "/make/nissan" },
  { label: "Ford", href: "/make/ford" },
  { label: "Windhoek", href: "/town/windhoek" },
  { label: "Oshakati", href: "/town/oshakati" },
  { label: "Walvis Bay", href: "/town/walvis-bay" },
  { label: "Swakopmund", href: "/town/swakopmund" },
  { label: "Rundu", href: "/town/rundu" },
];

// Extra vertical padding on phones gives each link a comfortable tap area; md and up stay as before
const linkClass = "inline-block py-1.5 md:py-0 text-sm text-stone-600 hover:text-ink transition-colors break-words";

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

export default function Footer() {
  return (
    <footer className="bg-white border-t border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-[calc(2rem+env(safe-area-inset-bottom))]">
        <div className="grid grid-cols-2 md:grid-cols-12 gap-x-6 sm:gap-x-8 gap-y-8 md:gap-y-10">
          <div className="col-span-2 md:col-span-4">
            <Link href="/" aria-label="NamBuyer home">
              <img src="/logo.svg" alt="NamBuyer" className="h-10 w-auto" />
            </Link>
            <p className="mt-4 text-sm text-stone-600 leading-relaxed max-w-xs">
              Namibia&apos;s online marketplace for bargain, urgent-sale, damaged and end-of-life cars.
            </p>
          </div>

          {columns.map((col) => (
            <div key={col.title} className="min-w-0 md:col-span-2">
              <h3 className="text-sm font-semibold text-ink">{col.title}</h3>
              <ul className="mt-2 md:mt-4 space-y-0.5 md:space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <FooterAnchor link={l} />
                  </li>
                ))}
                {col.title === "Sell" && <SoldPageLink className={linkClass} />}
              </ul>
            </div>
          ))}

          <div className="col-span-2 md:col-span-2">
            <h3 className="text-sm font-semibold text-ink">Popular</h3>
            <ul className="mt-2 md:mt-4 grid grid-cols-2 md:grid-cols-1 gap-x-6 gap-y-0.5 md:gap-y-2.5">
              {popular.map((l) => (
                <li key={l.label}>
                  <FooterAnchor link={l} />
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 md:mt-12 pt-6 border-t border-stone-200 flex flex-col md:flex-row md:items-center md:justify-between gap-3 text-xs text-stone-500">
          <p>&copy; {new Date().getFullYear()} NamBuyer</p>
          <p className="md:text-center md:flex-1 md:px-8">
            NamBuyer connects buyers and sellers and does not own or guarantee the cars listed.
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
