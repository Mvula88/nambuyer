import Link from "next/link";
import {
  ArrowRight,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ScrollToTop from "@/components/ScrollToTop";
import LatestListings from "@/components/LatestListings";
import HeroSearch from "@/components/HeroSearch";
import HeroCarousel from "@/components/HeroCarousel";
import { barlowClass } from "@/lib/fonts";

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
    q: "How do I stay safe?",
    a: "Always view the car and check its NaTIS papers before paying. Never pay a deposit to someone you haven’t met.",
  },
];

export default function Home() {
  return (
    <div className={`min-h-screen bg-page ${barlowClass}`}>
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
          </div>

          {/* Phones and tablets: photos under the text, edge to edge. The shape is a bit
              taller than the picture so the car fills the width without being cut off. */}
          <HeroCarousel className="lg:hidden relative aspect-[16/9] sm:aspect-[2/1] mb-5 sm:mb-6 -mx-4 sm:-mx-6" />

          <HeroSearch />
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
