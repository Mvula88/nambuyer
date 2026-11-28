import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ListingCard from "@/components/ListingCard";
import { createPublicClient } from "@/lib/supabase-public";
import { featuredFirst, makeSlugs, townSlugs } from "@/lib/utils";
import { ListingWithPhotos } from "@/types";

/** Server-rendered page for one make or one town, so Google can index it. */
export default async function SeoLandingPage({ kind, name }: { kind: "make" | "town"; name: string }) {
  let query = createPublicClient().from("listings").select("*, listing_photos(*)").eq("status", "active");
  query = kind === "make" ? query.eq("make", name) : query.eq("location", name);
  const { data } = await query.order("ranked_at", { ascending: false }).limit(60);
  const listings = featuredFirst((data as ListingWithPhotos[]) || []);

  const damagedCount = listings.filter((l) => l.vehicle_status === "accident_damaged").length;
  const heading = kind === "make" ? `${name} bargains & damaged ${name} cars for sale` : `Bargain & damaged cars for sale in ${name}`;
  const browseHref = kind === "make" ? `/cars?make=${encodeURIComponent(name)}` : `/cars?location=${encodeURIComponent(name)}`;
  const others = kind === "make" ? makeSlugs.filter((m) => m.name !== name) : townSlugs.filter((t) => t.name !== name);

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main className="pt-24 sm:pt-28 pb-14 sm:pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="text-xs text-stone-500 mb-3">
            <Link href="/" className="hover:text-stone-900">Home</Link> / <Link href="/cars" className="hover:text-stone-900">Cars</Link> / {name}
          </nav>
          <h1 className="text-2xl md:text-3xl font-bold text-ink tracking-tight">{heading}</h1>
          <p className="mt-2 text-[15px] sm:text-base text-stone-600 max-w-3xl">
            {kind === "make"
              ? `Find below-market, urgent-sale, rebuilt and accident-damaged ${name} vehicles from sellers across Namibia.`
              : `Find below-market, urgent-sale, rebuilt and accident-damaged cars from sellers in and around ${name}.`}{" "}
            Every listing is checked by our team before it goes live. Make an offer or bid, and chat with the seller on NamBuyer.
          </p>
          <p className="mt-3 text-sm text-stone-500">
            {listings.length === 0
              ? "No cars listed right now."
              : `${listings.length} car${listings.length === 1 ? "" : "s"} for sale${damagedCount ? `, ${damagedCount} accident-damaged` : ""}.`}
          </p>

          {listings.length === 0 ? (
            <div className="mt-6 sm:mt-8 text-center py-12 sm:py-16 px-4 border border-dashed border-stone-200 rounded-xl">
              <p className="text-stone-600">No {kind === "make" ? name : ""} cars {kind === "town" ? `in ${name}` : ""} right now.</p>
              <p className="text-sm text-stone-500 mt-1">Save a search on the browse page and we&apos;ll tell you when one is listed.</p>
              <Link href={browseHref} className="inline-block mt-4 bg-brand-600 text-white px-5 py-2.5 rounded-lg text-sm font-semibold">
                Browse and set an alert
              </Link>
            </div>
          ) : (
            <div className="mt-6 sm:mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
              {listings.map((l) => (
                <ListingCard key={l.id} listing={l} />
              ))}
            </div>
          )}

          <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row sm:flex-wrap gap-3">
            <Link href={browseHref} className="px-5 py-3 sm:py-2.5 rounded-lg border border-stone-300 text-sm font-semibold text-center hover:bg-stone-50">
              Filter these cars
            </Link>
            <Link href="/sell" className="px-5 py-3 sm:py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold text-center">
              Sell your {kind === "make" ? name : "car"} for free
            </Link>
          </div>

          <section className="mt-10 sm:mt-14">
            <h2 className="text-sm font-semibold text-stone-500 uppercase tracking-wider mb-3">
              {kind === "make" ? "Other makes" : "Other towns"}
            </h2>
            <div className="flex flex-wrap gap-2">
              {others.map((o) => (
                <Link
                  key={o.slug}
                  href={`/${kind}/${o.slug}`}
                  className="px-3 py-2 lg:py-1.5 rounded-full border border-stone-200 text-sm text-stone-700 hover:border-brand-500 hover:text-brand-700"
                >
                  {o.name}
                </Link>
              ))}
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
