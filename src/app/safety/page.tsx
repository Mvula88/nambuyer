import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Safety Tips - NamBuyer",
  shareTitle: "Safety tips for buying and selling cars",
  description: "How to buy and sell bargain, damaged and end-of-life cars safely in Namibia.",
  path: "/safety",
});

const buyerSteps: [string, string][] = [
  ["See the car before you pay anything", "Never pay for a car you have only seen in photos, and never pay a deposit to “hold” it."],
  [
    "Check the registration papers",
    "The name and ID on the papers must match the seller. The VIN and engine numbers must match the car itself.",
  ],
  [
    "Check the NaTIS status",
    "New, used, built-up or deregistered? A deregistered car must be registered again before it can drive on public roads, which can mean a police clearance and a roadworthy test.",
  ],
  ["Bring a mechanic", "Especially for damaged, built-up or high-mileage cars. A short inspection can save you thousands."],
  ["Meet somewhere safe", "Choose a busy public place in daylight, and take someone with you."],
  [
    "Pay in a way you can trace",
    "Use a bank transfer, and only once you have the car, the keys and the signed papers. Avoid carrying large amounts of cash.",
  ],
];

const warningSigns = [
  "The seller asks for a deposit before you have seen the car.",
  "The price is far below every similar car and the seller is rushing you.",
  "The seller is “out of town” and wants to deliver the car after you pay.",
  "The name on the registration papers doesn’t match the seller’s ID.",
  "The seller wants to move the chat off NamBuyer straight away.",
  "You are asked to pay into a personal account in someone else’s name.",
];

const sellerSteps: [string, string][] = [
  [
    "Hand over only when the money has cleared",
    "Check your own banking app. A screenshot or SMS of a payment is not proof.",
  ],
  ["Be honest in your listing", "Show the damage and the problems. It saves wasted viewings and protects you after the sale."],
  [
    "Sign a simple sale agreement",
    "Write down the buyer’s name and ID number, the price, the date and the car’s VIN, and both of you sign it.",
  ],
  [
    "Change the ownership at NaTIS together",
    "Until the car is in the buyer’s name, you can still be billed for licence fees and fines. If a buyer never changes it, the car can end up deregistered.",
  ],
];

function NumberedList({ items }: { items: [string, string][] }) {
  return (
    <ol className="divide-y divide-stone-300 border-y border-stone-300">
      {items.map(([title, text], i) => (
        <li key={title} className="py-4 sm:py-5 grid grid-cols-[2.25rem_1fr] sm:grid-cols-[3rem_1fr] gap-2">
          <span className="text-sm font-bold text-brand-600 tabular-nums pt-0.5">{String(i + 1).padStart(2, "0")}</span>
          <div>
            <p className="text-[15px] md:text-[16px] font-bold text-ink">{title}</p>
            <p className="text-[14px] md:text-[16px] text-stone-600 mt-0.5 leading-relaxed">{text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export default function SafetyPage() {
  return (
    <div className="min-h-screen bg-page">
      <Navbar />

      <main className="pt-16 md:pt-[72px]">
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 md:pt-14 pb-7 md:pb-12">
          <div className="max-w-3xl">
            <h1 className="text-[22px] md:text-[32px] lg:text-[40px] font-extrabold text-ink leading-[1.2]">
              Buying and selling safely
            </h1>
            <p className="mt-2 md:mt-4 text-[14px] md:text-[16px] text-stone-600 leading-relaxed">
              Most people on NamBuyer are honest. These steps protect you from the few who are not. NamBuyer connects you
              with the other person, but the sale itself is between the two of you.
            </p>
          </div>
        </section>

        <section className="bg-white border-y border-stone-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-14 lg:py-16">
            <h2 className="text-[20px] md:text-[24px] font-bold text-ink">If you&apos;re buying</h2>
            <p className="mt-4 text-[14px] md:text-[16px] text-stone-600 leading-relaxed max-w-2xl">
              Bargains are real, but so is the risk. Go through these before any money changes hands.
            </p>
            <ol className="mt-5 md:mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-7 sm:gap-y-10">
              {buyerSteps.map(([title, text], i) => (
                <li key={title} className="border-t-2 border-ink pt-5">
                  <span className="text-sm font-bold text-brand-600 tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                  <p className="mt-2 text-[16px] font-bold text-ink">{title}</p>
                  <p className="mt-2 text-[14px] md:text-[16px] text-stone-600 leading-relaxed">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-14 lg:py-16 grid md:grid-cols-[1fr_1.4fr] gap-5 sm:gap-8 md:gap-16">
          <div>
            <h2 className="text-[20px] md:text-[24px] font-bold text-ink">Warning signs of a scam</h2>
            <p className="mt-4 text-[14px] md:text-[16px] text-stone-600 leading-relaxed">If you notice any of these, stop and report the listing.</p>
          </div>
          <ul className="border-l-4 border-red-500 pl-5 sm:pl-6 space-y-3 sm:space-y-4">
            {warningSigns.map((s) => (
              <li key={s} className="text-[14px] md:text-[16px] text-ink leading-relaxed">
                {s}
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-white border-y border-stone-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-14 lg:py-16 grid md:grid-cols-[1fr_1.4fr] gap-5 sm:gap-8 md:gap-16">
            <div>
              <h2 className="text-[20px] md:text-[24px] font-bold text-ink">If you&apos;re selling</h2>
              <p className="mt-4 text-[14px] md:text-[16px] text-stone-600 leading-relaxed">
                Protect yourself during the sale, and after it.
              </p>
            </div>
            <NumberedList items={sellerSteps} />
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-14 lg:py-16 grid md:grid-cols-[1fr_1.4fr] gap-5 sm:gap-8 md:gap-16">
          <h2 className="text-[20px] md:text-[24px] font-bold text-ink">Something wrong?</h2>
          <div className="space-y-4 text-[14px] md:text-[16px] text-stone-700 leading-relaxed break-words">
            <p>
              Use the <strong className="text-ink">Report this listing</strong> button on the car&apos;s page. Our team looks
              at every report and removes listings that break the rules. We don&apos;t tell the seller who reported it.
            </p>
            <p>
              You can also WhatsApp us on{" "}
              <a
                href="https://wa.me/264836730154"
                target="_blank"
                rel="noopener noreferrer"
                className="text-brand-700 font-semibold underline underline-offset-4"
              >
                +264 83 673 0154
              </a>{" "}
              or email{" "}
              <a href="mailto:info@nambuyer.com" className="text-brand-700 font-semibold underline underline-offset-4">
                info@nambuyer.com
              </a>
              . If you have lost money, report it to the Namibian Police as well.
            </p>
            <p className="text-sm text-stone-500">
              See our{" "}
              <Link href="/terms" className="underline underline-offset-4 hover:text-ink">
                Terms of Use
              </Link>{" "}
              for how NamBuyer works.
            </p>
          </div>
        </section>

        <section className="bg-brand-900 text-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-14 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <h2 className="text-[20px] md:text-[28px] leading-tight font-bold max-w-xl">Ready to find your next car?</h2>
            <div className="flex flex-wrap gap-3">
              <Link href="/cars" className="inline-flex h-10 items-center justify-center px-5 rounded-[10px] text-[15px] bg-fresh-300 hover:bg-fresh-400 text-brand-950 font-semibold text-center">
                Browse cars
              </Link>
              <Link href="/sell" className="inline-flex h-10 items-center justify-center px-5 rounded-[10px] text-[15px] border border-white/40 hover:bg-white/10 font-semibold text-center">
                Sell your car
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
