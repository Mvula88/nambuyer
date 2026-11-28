import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const metadata = {
  title: "About Us - NamBuyer",
  description:
    "NamBuyer is Namibia's online marketplace for bargain, urgent-sale, damaged and end-of-life cars. Checked listings, honest condition reports and safe on-site chat.",
  alternates: { canonical: "/about" },
};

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
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 md:pt-20 pb-14 grid md:grid-cols-2 gap-10 md:gap-14 items-center">
          <div>
            <p className="text-sm font-semibold text-brand-600">About NamBuyer</p>
            <h1 className="mt-3 text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-ink leading-[1.05]">
              Every car has a story. We help you sell it honestly.
            </h1>
            <p className="mt-6 text-lg text-stone-600 leading-relaxed max-w-xl">
              NamBuyer is Namibia&apos;s online marketplace for bargain, urgent-sale, damaged and end-of-life cars. We put
              people who need to sell quickly in touch with buyers looking for a real deal, anywhere in the country.
            </p>
          </div>
          <figure>
            <img
              src="/listings/mercedes-c180-w204/01.jpg"
              alt="Silver 2007 Mercedes-Benz C180 for sale on NamBuyer"
              className="w-full aspect-[4/3] object-cover rounded-2xl"
            />
            <figcaption className="mt-2 text-xs text-stone-500">
              A real NamBuyer listing: 2007 Mercedes-Benz C180, high mileage, priced to match.
            </figcaption>
          </figure>
        </section>

        {/* Why */}
        <section className="bg-white border-y border-stone-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-20 grid md:grid-cols-[1fr_1.4fr] gap-8 md:gap-16">
            <div>
              <h2 className="text-3xl font-bold text-ink tracking-tight">Why we started</h2>
              <p className="mt-6 text-xl md:text-2xl font-semibold text-brand-700 leading-snug">
                &ldquo;A car with a problem isn&apos;t a bad car. It just needs the right buyer.&rdquo;
              </p>
            </div>
            <div className="space-y-5 text-stone-700 text-[17px] leading-relaxed">
              <p>
                Selling a car with a problem is hard. Maybe it was in an accident, the gearbox is giving trouble, or you
                simply need the money this month. On general classified sites these cars get lost between the shiny ones,
                buyers don&apos;t trust them, and sellers get flooded with time-wasters.
              </p>
              <p>
                Buyers have the opposite problem. The bargains are out there, but it&apos;s hard to know what you&apos;re
                really looking at, and far too easy to get scammed.
              </p>
              <p>
                So we built a place just for these cars. Sellers say exactly what&apos;s wrong. Buyers see the full picture
                before they make an offer. And our team checks every listing in between.
              </p>
            </div>
          </div>
        </section>

        {/* What you'll find */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-20">
          <h2 className="text-3xl font-bold text-ink tracking-tight">What you&apos;ll find here</h2>
          <div className="mt-10 grid md:grid-cols-3 gap-x-10 gap-y-8">
            {categories.map((c) => (
              <div key={c.title} className="border-t-2 border-ink pt-5">
                <h3 className="text-lg font-bold text-ink">{c.title}</h3>
                <p className="mt-2 text-stone-600 leading-relaxed">{c.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-3 gap-3">
            <img src="/listings/mercedes-c180-w204/04.jpg" alt="" className="col-span-2 w-full h-56 md:h-80 object-cover rounded-2xl" />
            <img src="/listings/mercedes-c180-w204/12.jpg" alt="" className="w-full h-56 md:h-80 object-cover rounded-2xl" />
          </div>
        </section>

        {/* Safety */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-20 grid md:grid-cols-[1fr_1.4fr] gap-8 md:gap-16">
          <div>
            <h2 className="text-3xl font-bold text-ink tracking-tight">How we keep it safe</h2>
            <p className="mt-4 text-stone-600 leading-relaxed">
              Trust is the whole point. NamBuyer connects you with the other person, but the sale is between the two of
              you, so always view the car and check the original papers before you pay.
            </p>
            <Link href="/safety" className="inline-block mt-4 text-brand-700 font-semibold underline underline-offset-4">
              Read our safety tips
            </Link>
          </div>
          <ol className="divide-y divide-stone-300 border-y border-stone-300">
            {safety.map(([title, text], i) => (
              <li key={title} className="py-5 grid grid-cols-[3rem_1fr] gap-2">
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
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-16 text-[17px] leading-relaxed text-stone-700">
            <h2 className="text-3xl font-bold text-ink tracking-tight mb-5">Who we are</h2>
            <p>
              NamBuyer is a Namibian business, run by <strong className="text-ink">Digital Wave Technologies cc t/a NamBuyer</strong>.
              We work fully online, so you can buy or sell from Katima to Lüderitz without leaving home.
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
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-16 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight max-w-xl">Got a car to sell, or looking for a deal?</h2>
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
