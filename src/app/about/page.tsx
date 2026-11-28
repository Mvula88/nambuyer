import Link from "next/link";
import {
  BadgeCheck,
  CarFront,
  ClipboardCheck,
  Eye,
  Flag,
  FileCheck,
  Mail,
  MessageCircle,
  Recycle,
  Tag,
  Wrench,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const metadata = {
  title: "About Us - NamBuyer",
  description:
    "NamBuyer is Namibia's online marketplace for bargain, urgent-sale, damaged and end-of-life cars. Checked listings, honest condition reports and safe on-site chat.",
  alternates: { canonical: "/about" },
};

const whatWeDo = [
  {
    title: "Bargains & urgent sales",
    text: "Good cars priced to sell fast, often below market value. We show how much below, so you can see the deal.",
    Icon: Tag,
  },
  {
    title: "Damaged & mechanical",
    text: "Accident-damaged cars and cars with mechanical problems, described honestly, for buyers who can repair them.",
    Icon: Wrench,
  },
  {
    title: "End-of-life & scrap",
    text: "Cars too old or broken to repair. Send them to us and we'll make an offer or connect you with a scrap yard.",
    Icon: Recycle,
  },
];

const trust = [
  { title: "Every listing is checked", text: "Our team reviews each car before buyers can see it.", Icon: ClipboardCheck },
  {
    title: "Papers checked privately",
    text: "Sellers upload the registration papers. Only our team sees them; buyers see a \"Papers checked\" badge.",
    Icon: FileCheck,
  },
  {
    title: "Verified sellers",
    text: "Sellers can have their ID and phone number checked to earn the Verified seller badge.",
    Icon: BadgeCheck,
  },
  {
    title: "Condition up front",
    text: "Damage, mechanical problems, write-off and NaTIS status are shown before you make an offer.",
    Icon: Eye,
  },
  {
    title: "Chat safely on NamBuyer",
    text: "Buyers and sellers talk on the site. Phone numbers stay private until you choose to share them.",
    Icon: MessageCircle,
  },
  {
    title: "Report anything suspicious",
    text: "Every car has a Report button. We look at every report and remove listings that break our rules.",
    Icon: Flag,
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-page">
      <Navbar />

      <main className="pt-[72px]">
        <section className="pt-14 pb-10 px-4">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-ink">About NamBuyer</h1>
            <p className="mt-5 text-lg text-stone-600 leading-relaxed">
              NamBuyer is Namibia&apos;s online marketplace for bargain, urgent-sale, damaged and end-of-life cars. We
              connect people who need to sell a car quickly with buyers looking for a good deal, anywhere in the country.
            </p>
          </div>
        </section>

        <section className="pb-12 px-4">
          <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-4 text-stone-700 leading-relaxed">
            <h2 className="text-2xl font-bold text-ink">Why we started</h2>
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
        </section>

        <section className="py-12 bg-white border-y border-stone-200 px-4">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight text-center mb-8">What you&apos;ll find here</h2>
            <div className="grid sm:grid-cols-3 gap-5">
              {whatWeDo.map(({ title, text, Icon }) => (
                <div key={title} className="rounded-2xl p-6 border border-stone-200 bg-page">
                  <Icon className="w-8 h-8 text-brand-600" />
                  <p className="mt-3 font-bold text-ink">{title}</p>
                  <p className="text-sm text-stone-600 mt-1">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-14 px-4">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight text-center">How we keep it safe</h2>
            <p className="text-center text-stone-600 mt-2 mb-8">Trust is the whole point of NamBuyer.</p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {trust.map(({ title, text, Icon }) => (
                <div key={title} className="bg-white rounded-2xl p-6 border border-stone-200">
                  <Icon className="w-7 h-7 text-brand-600" />
                  <p className="mt-3 font-bold text-ink">{title}</p>
                  <p className="text-sm text-stone-600 mt-1">{text}</p>
                </div>
              ))}
            </div>
            <p className="text-center text-sm text-stone-500 mt-8 max-w-2xl mx-auto">
              NamBuyer connects buyers and sellers; the sale itself is between the two of you. Always view the car and check
              the original papers before you pay. Read our{" "}
              <Link href="/safety" className="text-brand-600 underline">
                safety tips
              </Link>
              .
            </p>
          </div>
        </section>

        <section className="pb-14 px-4">
          <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-stone-200 p-6 sm:p-8">
            <h2 className="text-2xl font-bold text-ink">Who we are</h2>
            <p className="mt-3 text-stone-700 leading-relaxed">
              NamBuyer is a Namibian business, operated by <strong>Digital Wave Technologies cc t/a NamBuyer</strong>. We work
              fully online, so you can buy or sell from anywhere in Namibia.
            </p>
            <div className="mt-5 grid sm:grid-cols-2 gap-3 text-sm">
              <a
                href="https://wa.me/264813214813"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-xl border border-stone-200 px-4 py-3 hover:border-brand-500"
              >
                <MessageCircle className="w-4 h-4 text-brand-600" />
                WhatsApp +264 81 321 4813
              </a>
              <a
                href="mailto:info@nambuyer.com"
                className="flex items-center gap-2 rounded-xl border border-stone-200 px-4 py-3 hover:border-brand-500"
              >
                <Mail className="w-4 h-4 text-brand-600" />
                info@nambuyer.com
              </a>
            </div>
          </div>
        </section>

        <section className="pb-20 text-center px-4">
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/cars"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold"
            >
              <CarFront className="w-5 h-5" />
              Browse Cars
            </Link>
            <Link
              href="/sell"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-ink font-semibold"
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
