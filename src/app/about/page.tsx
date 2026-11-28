import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const description =
  "NamBuyer is Namibia's online marketplace for bargain, urgent-sale, damaged and end-of-life cars. Checked listings, honest condition reports and safe on-site chat.";

export const metadata: Metadata = {
  title: "About Us - NamBuyer",
  description,
  alternates: { canonical: "/about" },
  // How the page looks when the link is shared on WhatsApp, Facebook, etc.
  openGraph: {
    title: "About NamBuyer",
    description,
    url: "/about",
    siteName: "NamBuyer",
    type: "website",
    images: [{ url: "/hero/golf-r-damaged-v2.jpg", width: 1944, height: 860 }],
  },
  twitter: { card: "summary_large_image", title: "About NamBuyer", description, images: ["/hero/golf-r-damaged-v2.jpg"] },
};

const h2 = "text-2xl sm:text-3xl font-bold text-ink tracking-tight";

const categories = [
  {
    title: "Bargains & urgent sales",
    text: "Good cars priced to sell fast. When the seller knows the market value, we show how far below it the price is.",
  },
  {
    title: "Damaged & mechanical",
    text: "Accident damage, a tired gearbox, an engine that needs work. Described honestly, for buyers who can fix it.",
  },
  {
    title: "End of life & scrap",
    text: "Cars that are too far gone. Send yours in and we'll make an offer or put you in touch with a scrap yard.",
  },
];

const safety = [
  ["Every listing is checked", "Nothing goes live until our team has looked at it."],
  ["Papers checked privately", "Sellers upload the registration papers. Only we see them. Buyers see “Papers checked”."],
  ["Verified sellers", "Sellers can have their ID and phone number checked for the Verified seller badge."],
  ["Condition up front", "Damage, mechanical problems, write-off and NaTIS status are on the page before you make an offer."],
  ["Chat stays on NamBuyer", "Your phone number stays private until you decide to share it."],
  ["Report button on every car", "We look at every report and remove listings that break the rules."],
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-page">
      <Navbar />

      <main className="pt-[72px]">
        {/* Intro */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-9 sm:pt-12 md:pt-20 pb-10 sm:pb-14">
          <div className="max-w-3xl">
            <h1 className="text-[2.5rem] sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-ink leading-[1.05]">
              About NamBuyer
            </h1>
            <p className="mt-5 sm:mt-6 text-[17px] sm:text-lg text-stone-600 leading-relaxed max-w-xl">
              NamBuyer is Namibia&apos;s online marketplace for bargain, urgent-sale, damaged and end-of-life cars. We
              connect people who need to sell a car quickly with buyers looking for a good deal, anywhere in the country.
            </p>
          </div>
        </section>

        {/* Why */}
        <section className="bg-white border-y border-stone-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 md:py-20 grid md:grid-cols-[1fr_1.4fr] gap-5 md:gap-16">
            <div>
              <h2 className={h2}>Why we started</h2>
            </div>
            <div className="space-y-4 sm:space-y-5 text-stone-700 text-[17px] leading-relaxed">
              <p>
                Selling a car with a problem is hard. Maybe it was in an accident, the gearbox is giving trouble, or you need
                the money this month. On general classified sites these cars get lost between perfect cars, buyers don&apos;t
                trust them, and sellers get flooded with time-wasters.
              </p>
              <p>
                For buyers it&apos;s the opposite problem: there are real bargains out there, but it&apos;s hard to know what
                you&apos;re looking at, and too easy to get scammed.
              </p>
              <p>
                NamBuyer is built for exactly these cars. Sellers describe the car honestly, buyers see the full picture
                before they make an offer, and our team checks every listing in between.
              </p>
            </div>
          </div>
        </section>

        {/* What you'll find */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 md:py-20">
          <h2 className={h2}>What you&apos;ll find here</h2>
          <div className="mt-6 sm:mt-10 grid md:grid-cols-3 gap-x-10 gap-y-7">
            {categories.map((c) => (
              <div key={c.title} className="border-t-2 border-ink pt-5">
                <h3 className="text-lg font-bold text-ink">{c.title}</h3>
                <p className="mt-2 text-stone-600 leading-relaxed">{c.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Safety */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-0 sm:pt-4 pb-10 sm:pb-14 md:pb-20 grid md:grid-cols-[1fr_1.4fr] gap-6 md:gap-16">
          <div>
            <h2 className={h2}>How we keep it safe</h2>
            <p className="mt-4 text-stone-600 leading-relaxed">
              Trust is the whole point. NamBuyer connects you with the other person, but the sale is between the two of
              you, so always view the car and check the original papers before you pay.
            </p>
            <Link href="/safety" className="inline-block mt-3 py-1 text-brand-700 font-semibold underline underline-offset-4">
              Read our safety tips
            </Link>
          </div>
          <ol className="divide-y divide-stone-300 border-y border-stone-300">
            {safety.map(([title, text], i) => (
              <li key={title} className="py-4 sm:py-5 grid grid-cols-[2.25rem_1fr] sm:grid-cols-[3rem_1fr] gap-2">
                <span className="text-sm font-bold text-brand-600 tabular-nums pt-0.5">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <p className="font-bold text-ink">{title}</p>
                  <p className="text-stone-600 mt-0.5">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Who */}
        <section className="bg-white border-y border-stone-200">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 md:py-16 text-[17px] leading-relaxed text-stone-700">
            <h2 className={`${h2} mb-4 sm:mb-5`}>Who we are</h2>
            <p>
              NamBuyer is a Namibian business. We work fully online, so you can buy or sell from anywhere in Namibia.
            </p>
            <p className="mt-4">
              Questions? WhatsApp us on{" "}
              <a href="https://wa.me/264813214813" target="_blank" rel="noopener noreferrer" className="text-brand-700 font-semibold underline underline-offset-4">
                +264 81 321 4813
              </a>{" "}
              or email{" "}
              <a href="mailto:info@nambuyer.com" className="text-brand-700 font-semibold underline underline-offset-4">
                info@nambuyer.com
              </a>
              .
            </p>
          </div>
        </section>

        {/* CTA */}
        <section className="bg-brand-900 text-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14 md:py-16 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <h2 className="text-[1.75rem] leading-tight sm:text-3xl md:text-4xl font-bold tracking-tight max-w-xl">Got a car to sell, or looking for a deal?</h2>
            <div className="flex flex-col sm:flex-row gap-3">
              <Link href="/sell" className="px-7 py-3.5 rounded-xl bg-fresh-300 hover:bg-fresh-400 text-brand-950 font-semibold text-center">
                Sell your car
              </Link>
              <Link href="/cars" className="px-7 py-3.5 rounded-xl border border-white/40 hover:bg-white/10 font-semibold text-center">
                Browse cars
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
