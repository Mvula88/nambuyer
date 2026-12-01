import Link from "next/link";
import { ArrowRight, BadgeCheck, FileCheck2, Gavel, PhoneOff, Recycle, Tag } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ScrollToTop from "@/components/ScrollToTop";
import LatestListings from "@/components/LatestListings";
import HeroSearch from "@/components/HeroSearch";
import HeroCarousel from "@/components/HeroCarousel";

// Only claims that are true today: listings are reviewed (not the cars), chat stays on
// NamBuyer, and the papers badge shows only once our team has checked the papers.
const trustPoints = [
  { icon: FileCheck2, title: "Every listing reviewed", text: "Our team checks each listing before it goes live." },
  { icon: PhoneOff, title: "Your number stays private", text: "Buyers and sellers chat on NamBuyer." },
  // Same icon as the real badge on car cards and car pages
  { icon: BadgeCheck, title: "Papers checked badge", text: "Shown on cars whose registration papers we verified." },
];

const sellerPoints = [
  { icon: Tag, text: "Free to list" },
  { icon: Gavel, text: "Offers or auction, you choose" },
  { icon: PhoneOff, text: "Your number stays private" },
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
    <div className="min-h-screen bg-page">
      <Navbar />

      {/* Hero */}
      <section className="relative pt-16 md:pt-[72px] overflow-hidden">
        {/* Rotating car pictures on the right, fading into the page on their left edge */}
        <HeroCarousel className="hidden lg:block absolute top-[72px] right-0 w-[60%] max-w-[1100px] aspect-[1944/860]" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

          <div className="max-w-xl pt-8 pb-7 sm:pt-12 sm:pb-10 lg:pt-10 lg:pb-12 lg:min-h-[400px] lg:flex lg:flex-col lg:justify-center">
            <h1 className="text-[clamp(2.5rem,12.5vw,2.85rem)] leading-[1.04] sm:text-[4rem] font-bold text-ink">
              Good cars at
              <br />
              <span className="relative inline-block text-brand-600">
                bargain prices.
                <svg
                  className="absolute left-[50%] -bottom-3 w-[48%] h-4 text-brand-600"
                  viewBox="0 0 200 16"
                  preserveAspectRatio="none"
                  fill="none"
                  aria-hidden
                >
                  <path d="M2 13 C 60 3, 140 1, 198 6" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                </svg>
              </span>
            </h1>

            <p className="mt-6 sm:mt-8 max-w-lg text-[17px] sm:text-xl text-ink/85 leading-relaxed">
              Buy and sell below-market and accident-damaged cars across Namibia. Make an offer, agree a price, done.
            </p>
            <Link
              href="/sell"
              className="mt-4 sm:mt-5 inline-flex items-center gap-1.5 py-1 text-[15px] sm:text-base font-semibold text-brand-700 hover:text-brand-800"
            >
              Selling a car? List it free <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Phones and tablets: photos under the text, edge to edge. The shape is a bit
              taller than the picture so the car fills the width without being cut off. */}
          <HeroCarousel className="lg:hidden relative aspect-[16/9] sm:aspect-[2/1] mb-5 sm:mb-6 -mx-4 sm:-mx-6" />

          <HeroSearch />

          <ul className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-8">
            {trustPoints.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <p className="flex items-center gap-2 font-semibold text-ink leading-tight">
                  <Icon className="w-[18px] h-[18px] shrink-0 text-brand-600" strokeWidth={2} aria-hidden />
                  {title}
                </p>
                <p className="text-sm text-stone-600 mt-1">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Latest cars */}
      <section className="pt-16 pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4 mb-6">
            <h2 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">Latest cars</h2>
            <Link href="/cars" className="text-brand-600 hover:text-brand-700 font-semibold shrink-0 inline-flex items-center gap-1">
              See all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <LatestListings />
        </div>
      </section>

      {/* Sellers */}
      <section className="bg-brand-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <div>
            <h2 className="text-3xl sm:text-4xl font-bold">Got a car you need to sell?</h2>
            <p className="mt-3 max-w-xl text-[17px] sm:text-lg text-white/85 leading-relaxed">
              Damaged, broken down, or you just need the money. List it free in about 5 minutes and let buyers send
              you offers.
            </p>
            <Link
              href="/sell"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-fresh-300 hover:bg-fresh-400 text-brand-950 font-semibold px-6 py-3.5"
            >
              List my car free <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="space-y-6">
            <ul className="space-y-4">
              {sellerPoints.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-3 text-[17px] font-medium">
                  <Icon className="w-[18px] h-[18px] shrink-0 text-fresh-300" strokeWidth={2} aria-hidden />
                  {text}
                </li>
              ))}
            </ul>
            <p className="flex items-start gap-2 text-sm text-white/75">
              <Recycle className="w-4 h-4 mt-0.5 shrink-0 text-fresh-300" strokeWidth={2} aria-hidden />
              <span>
                Scrap car?{" "}
                <Link href="/sell" className="underline underline-offset-2 hover:text-white">
                  Send us the details
                </Link>{" "}
                and our team will look at it and contact you.
              </span>
            </p>
          </div>
        </div>
      </section>

      {/* Help */}
      <section id="help" className="scroll-mt-20 py-20 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight text-center">Questions?</h2>
          <div className="mt-10 divide-y divide-stone-200 border-y border-stone-200">
            {faqs.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex items-center justify-between cursor-pointer list-none font-semibold text-ink">
                  {f.q}
                  <span className="text-brand-600 text-xl leading-none group-open:rotate-45 transition-transform">+</span>
                </summary>
                <p className="mt-3 text-stone-600">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <Footer />
      <ScrollToTop />
    </div>
  );
}
