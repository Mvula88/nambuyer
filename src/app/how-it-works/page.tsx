import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CarFront,
  ClipboardList,
  Handshake,
  Laptop,
  MessageCircle,
  ShieldCheck,
  Tag,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "How It Works - NamBuyer",
  shareTitle: "How NamBuyer works",
  description: "How buying and selling bargain and damaged cars works on NamBuyer.",
  path: "/how-it-works",
});

const buyerSteps = [
  { title: "Find a Car", text: "Browse verified listings. Filter by make, town, price and condition.", Icon: Laptop },
  { title: "Make an Offer", text: "Send the seller an offer, or bid before an auction ends.", Icon: Handshake },
  { title: "Take It Home", text: "Agree on viewing and payment in your chat, then drive away.", Icon: CarFront },
];

const sellerSteps = [
  { title: "List Your Car", text: "Add photos, the condition and your bargain price. It's free.", Icon: ClipboardList },
  { title: "We Check It", text: "Our team reviews every listing before it goes live, usually within 24 hours.", Icon: BadgeCheck },
  { title: "Pick a Buyer", text: "Compare offers, chat with buyers and accept the best deal.", Icon: Tag },
];

const promises = [
  { title: "Every listing checked", text: "Admins approve cars before buyers can see them.", Icon: ShieldCheck },
  { title: "Chat safely on-site", text: "Phone numbers stay private until you choose to share them.", Icon: MessageCircle },
  { title: "Honest condition", text: "Damage, rebuilds and known issues are shown up front.", Icon: BadgeCheck },
];

function Steps({ steps }: { steps: typeof buyerSteps }) {
  return (
    <div className="flex flex-col md:flex-row items-stretch md:items-center justify-center gap-6 md:gap-8">
      {steps.map(({ title, text, Icon }, i) => (
        <div key={title} className="flex items-center gap-6 md:gap-8 flex-1">
          <div className="flex items-center gap-4 sm:gap-5 min-w-0">
            <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-brand-100 flex items-center justify-center shrink-0">
              <Icon className="w-7 h-7 sm:w-9 sm:h-9 text-brand-600" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-brand-600">STEP {i + 1}</p>
              <p className="text-lg sm:text-xl font-bold text-ink">{title}</p>
              <p className="text-stone-600 text-sm mt-0.5">{text}</p>
            </div>
          </div>
          {i < steps.length - 1 && <ArrowRight className="hidden md:block w-6 h-6 text-brand-600 shrink-0" />}
        </div>
      ))}
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-center gap-3 sm:gap-6 mb-7 sm:mb-10">
      <span className="w-6 sm:w-16 h-0.5 bg-brand-600 shrink-0" />
      <h2 className="min-w-0 text-center text-2xl sm:text-3xl font-bold text-ink tracking-tight sm:whitespace-nowrap">
        {children}
      </h2>
      <span className="w-6 sm:w-16 h-0.5 bg-brand-600 shrink-0" />
    </div>
  );
}

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen bg-page">
      <Navbar />

      <main className="pt-16 md:pt-[72px]">
        <section className="pt-10 sm:pt-14 pb-8 sm:pb-10 text-center px-4">
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-ink">How It Works</h1>
          <p className="mt-3 sm:mt-4 text-[17px] sm:text-lg text-stone-600 max-w-2xl mx-auto">
            NamBuyer connects people selling bargain, damaged and rebuilt cars with buyers across Namibia — simply and
            safely.
          </p>
        </section>

        <section className="py-10 sm:py-12">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <SectionTitle>Buying a car</SectionTitle>
            <Steps steps={buyerSteps} />
          </div>
        </section>

        <section className="py-10 sm:py-12 bg-white border-y border-stone-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <SectionTitle>Selling a car</SectionTitle>
            <Steps steps={sellerSteps} />
          </div>
        </section>

        <section className="py-10 sm:py-14">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid sm:grid-cols-3 gap-4 sm:gap-5">
            {promises.map(({ title, text, Icon }) => (
              <div key={title} className="bg-white rounded-2xl p-5 sm:p-6 border border-stone-200">
                <Icon className="w-8 h-8 text-brand-600" />
                <p className="mt-3 font-bold text-ink">{title}</p>
                <p className="text-sm text-stone-600 mt-1">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="pb-14 sm:pb-20 text-center px-4">
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center">
            <Link
              href="/cars"
              className="inline-flex items-center justify-center gap-2.5 bg-brand-600 hover:bg-brand-700 text-white px-8 py-4 rounded-xl font-semibold transition-colors"
            >
              <CarFront className="w-5 h-5" />
              Browse Cars
            </Link>
            <Link
              href="/sell"
              className="inline-flex items-center justify-center gap-2.5 bg-white hover:bg-stone-50 text-ink px-8 py-4 rounded-xl font-semibold border-2 border-ink/80 transition-colors"
            >
              <Tag className="w-5 h-5" />
              Sell Your Car
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
