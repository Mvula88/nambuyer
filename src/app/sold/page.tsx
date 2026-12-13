import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { createPublicClient } from "@/lib/supabase-public";
import { pageMetadata } from "@/lib/seo";
import { listingTitle, SOLD_PAGE_MIN } from "@/lib/utils";
import { ListingWithPhotos } from "@/types";

export const revalidate = 600;

export const metadata: Metadata = pageMetadata({
  title: "Cars Sold on NamBuyer | NamBuyer",
  description: "Cars that sellers across Namibia sold to buyers they met on NamBuyer. List yours for free.",
  path: "/sold",
});

function daysToSell(l: ListingWithPhotos) {
  if (!l.sold_at) return null;
  const days = Math.max(0, Math.round((new Date(l.sold_at).getTime() - new Date(l.created_at).getTime()) / 86_400_000));
  return days === 0 ? "Sold the same day" : `Sold in ${days} day${days === 1 ? "" : "s"}`;
}

/**
 * Cars sold through NamBuyer, to show buyers and sellers the platform works.
 * Hidden (404) until at least SOLD_PAGE_MIN cars have sold through NamBuyer.
 * Shows no seller names and no sale prices.
 */
export default async function SoldPage() {
  const { data, count } = await createPublicClient()
    .from("listings")
    .select("*, listing_photos(*)", { count: "exact" })
    .eq("status", "sold")
    .eq("sold_via", "nambuyer")
    .neq("vehicle_status", "end_of_life")
    .order("sold_at", { ascending: false })
    .limit(60);

  const total = count || 0;
  if (total < SOLD_PAGE_MIN) notFound();
  const listings = (data as ListingWithPhotos[]) || [];
  const towns = new Set(listings.map((l) => l.location)).size;

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main className="pt-24 sm:pt-28 pb-14 sm:pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-2xl md:text-3xl font-bold text-ink tracking-tight">Sold on NamBuyer</h1>
          <p className="mt-2 text-[15px] sm:text-base text-stone-600 max-w-3xl">
            {total} cars sold to buyers who found them on NamBuyer{towns > 1 ? `, from ${towns} towns across Namibia` : ""}.
            Every car was checked by our team before it went live.
          </p>
          <div className="mt-5 flex flex-col sm:flex-row gap-3">
            <Link href="/sell" className="px-5 py-3 sm:py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold text-center">
              Sell your car for free
            </Link>
            <Link href="/cars" className="px-5 py-3 sm:py-2.5 rounded-lg border border-stone-300 text-sm font-semibold text-center hover:bg-stone-50">
              Browse cars for sale
            </Link>
          </div>

          <div className="mt-8 sm:mt-10 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {listings.map((l) => {
              const photo = [...(l.listing_photos || [])].sort((a, b) => a.position - b.position)[0];
              const speed = daysToSell(l);
              return (
                <div key={l.id} className="bg-white rounded-xl border border-stone-200 overflow-hidden">
                  <div className="relative aspect-[4/3] bg-stone-100">
                    {photo ? (
                      <img src={photo.photo_url} alt={listingTitle(l)} className="w-full h-full object-cover" loading="lazy" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-stone-300 text-sm">No photo</div>
                    )}
                    <span className="absolute top-2 left-2 inline-flex items-center gap-1 bg-brand-600 text-white text-[11px] font-semibold px-2 py-0.5 rounded">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden />
                      Sold
                    </span>
                  </div>
                  <div className="p-3 sm:p-4">
                    <h2 className="font-semibold text-stone-900 text-sm sm:text-base truncate">{listingTitle(l)}</h2>
                    <p className="text-xs text-stone-500 mt-0.5">{l.location}</p>
                    {speed && <p className="text-xs font-medium text-brand-700 mt-1.5">{speed}</p>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
