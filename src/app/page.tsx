import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Gavel, Lock, MapPin, ShieldCheck } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ScrollToTop from "@/components/ScrollToTop";
import LatestListings from "@/components/LatestListings";
import CategoryBar from "@/components/CategoryBar";
import { namibianTowns } from "@/lib/utils";

// Only claims that are true today: listings are reviewed (not the cars), chat stays on
// NamBuyer, and buyers can make offers, bid or propose swaps.
const trustPoints = [
  { icon: ShieldCheck, title: "Every listing checked", text: "Our team reviews each listing before it goes live." },
  { icon: Lock, title: "Number stays private", text: "Chat on NamBuyer until you decide to share it." },
  { icon: Gavel, title: "Offers, bids or swaps", text: "Make an offer, bid in an auction or propose a swap." },
];

const faqs = [
  {
    q: "Is it free to list my car?",
    a: "Yes. Listing is free. Our team checks every car before it goes live, usually within 24 hours.",
  },
  {
    q: "How do I contact a seller?",
    a: "Open the car and tap “Message seller”, or send an offer. You chat on NamBuyer — phone numbers stay private.",
  },
  {
    q: "How do offers and auctions work?",
    a: "With offers, the seller picks the offer they like. With auctions, buyers bid until the timer ends and the seller accepts a bid.",
  },
  {
    q: "Does NamBuyer inspect the cars?",
    a: "No. Our team reviews every listing and can check the registration papers, but we don’t inspect the car itself. Always view the car and check the papers before you pay.",
  },
  {
    q: "How do I stay safe?",
    a: "Always view the car and check its NaTIS papers before paying. Never pay a deposit to someone you haven’t met.",
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      {/* Room for the fixed header (and its search bar on phones and tablets) */}
      <div className="pt-[138px] md:pt-[154px] lg:pt-20">
        <Suspense>
          <CategoryBar />
        </Suspense>
      </div>

      <main className="max-w-[1320px] mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-16 space-y-12 sm:space-y-14">
        {/* Welcome */}
        <section className="rounded-[16px] md:rounded-[20px] bg-[#F1F7F2] p-[18px] md:p-7 lg:px-8 lg:py-8 grid gap-7 lg:grid-cols-[1.1fr_1fr] lg:items-center">
          <div>
            <h1 className="text-[22px] md:text-[28px] lg:text-[32px] leading-[1.2] font-extrabold text-ink">
              Buy and sell cars <span className="text-brand-600">at better value.</span>
            </h1>
            <p className="mt-2 md:mt-3 max-w-xl text-[14px] md:text-[16px] text-stone-700 leading-relaxed">
              Bargains, accident-damaged cars and cars with mechanical issues from private sellers across Namibia. Any car, any
              condition, and listing is free.
            </p>
            <Link
              href="/sell"
              className="mt-4 md:mt-5 inline-flex h-10 items-center rounded-[10px] bg-brand-600 hover:bg-brand-700 px-5 text-[15px] font-semibold text-white transition-colors"
            >
              List your car free
            </Link>
          </div>
          <ul className="hidden md:grid gap-8 lg:gap-6 grid-cols-3">
            {trustPoints.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <span className="w-9 h-9 rounded-full bg-white flex items-center justify-center">
                  <Icon className="w-[18px] h-[18px] text-brand-600" strokeWidth={1.75} aria-hidden />
                </span>
                <div>
                  <p className="mt-3 text-[14px] font-semibold text-ink">{title}</p>
                  <p className="mt-1 text-[13px] text-stone-600 leading-snug">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <div className="flex items-center justify-between gap-4 mb-5">
            <h2 className="text-[20px] md:text-[22px] font-bold text-ink">Just listed</h2>
            <Link
              href="/cars"
              aria-label="Show all"
              className="shrink-0 inline-flex items-center justify-center gap-1.5 w-11 h-11 sm:w-auto sm:h-auto rounded-full bg-stone-100 sm:bg-transparent font-semibold text-ink sm:underline sm:underline-offset-4 hover:text-brand-700"
            >
              <span className="hidden sm:inline">Show all</span> <ArrowRight className="w-5 h-5 sm:w-4 sm:h-4" />
            </Link>
          </div>
          <LatestListings limit={10} />
        </section>

        <section>
          <div className="flex items-center justify-between gap-4 mb-5">
            <h2 className="text-[20px] md:text-[22px] font-bold text-ink">Biggest discounts</h2>
            <Link
              href="/cars?deals=1&sort=discount"
              aria-label="Show all"
              className="shrink-0 inline-flex items-center justify-center gap-1.5 w-11 h-11 sm:w-auto sm:h-auto rounded-full bg-stone-100 sm:bg-transparent font-semibold text-ink sm:underline sm:underline-offset-4 hover:text-brand-700"
            >
              <span className="hidden sm:inline">Show all</span> <ArrowRight className="w-5 h-5 sm:w-4 sm:h-4" />
            </Link>
          </div>
          <LatestListings limit={5} mode="deals" />
        </section>

        <section>
          <h2 className="text-[20px] md:text-[22px] font-bold text-ink mb-4">Cars near you</h2>
          <ul className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
            {namibianTowns.slice(0, 12).map((t) => (
              <li key={t}>
                <Link
                  href={`/cars?location=${encodeURIComponent(t)}`}
                  className="flex h-11 items-center gap-2 rounded-xl border border-stone-200 px-3.5 text-[14px] font-medium text-ink hover:border-ink transition-colors"
                >
                  <MapPin className="w-4 h-4 shrink-0 text-stone-400" strokeWidth={1.75} aria-hidden />
                  <span className="truncate">{t}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Help */}
        <section id="help" className="scroll-mt-28 max-w-3xl">
          <h2 className="text-[20px] md:text-[22px] font-bold text-ink">Questions?</h2>
          <div className="mt-3 divide-y divide-stone-200 border-y border-stone-200">
            {faqs.map((f) => (
              <details key={f.q} className="group py-4">
                <summary className="flex items-center justify-between gap-4 cursor-pointer list-none text-[15px] md:text-[16px] font-semibold text-ink">
                  {f.q}
                  <span className="text-brand-600 text-xl leading-none group-open:rotate-45 transition-transform">+</span>
                </summary>
                <p className="mt-2 text-[14px] md:text-[15px] leading-relaxed text-stone-600">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <Footer />
      <ScrollToTop />
    </div>
  );
}
