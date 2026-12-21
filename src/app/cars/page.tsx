"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, SlidersHorizontal, X } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ListingCard, { cardGridClass } from "@/components/ListingCard";
import CategoryBar from "@/components/CategoryBar";
import { createClient } from "@/lib/supabase-client";
import { bodyTypeLabels, carMakes, conditionFilters, discountPercent, featuredFirst, namibianTowns, natisLabels } from "@/lib/utils";
import SaveSearchButton from "@/components/SaveSearchButton";
import { BodyType, ListingWithPhotos, NatisStatus } from "@/types";

const bodyPlural: Record<BodyType, string> = {
  car: "Cars",
  bakkie: "Bakkies",
  suv: "SUVs",
  minibus: "Minibuses",
  truck: "Trucks",
  other: "Vehicles",
};

const priceSteps = [20000, 50000, 100000, 150000, 250000, 400000];

// Same look as the Parts page filters. 16px on phones so iPhones don't zoom in when tapped.
const filterClass =
  "w-full min-w-0 bg-white border border-stone-200 rounded-lg px-3 py-2.5 text-base sm:text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500/40";
const checkClass = "flex items-center gap-2 cursor-pointer text-sm text-stone-700";

function BrowseCars() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const get = (k: string) => params.get(k) || "";

  const q = get("q");
  const make = get("make");
  const condition = get("type");
  const body = get("body") as BodyType | "";
  const natis = get("natis");
  const saleType = get("sale");
  const location = get("location");
  const maxPrice = get("max");
  const dealsOnly = get("deals") === "1";
  const swapOnly = get("swap") === "1";
  const showSold = get("sold") === "1";
  const hideWriteoffs = get("nowriteoff") === "1";
  const sort = get("sort") || "newest";

  const [listings, setListings] = useState<ListingWithPhotos[]>([]);
  const [loading, setLoading] = useState(true);
  const [moreOpen, setMoreOpen] = useState(params.get("filters") === "1");

  /** Change one filter in the address; the page reloads the cars from it */
  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.replace(`${pathname}${next.toString() ? `?${next}` : ""}`, { scroll: false });
  };

  const moreCount = [natis, saleType, hideWriteoffs, showSold].filter(Boolean).length;
  const anyFilter = [q, make, condition, body, natis, saleType, location, maxPrice, dealsOnly, swapOnly, showSold, hideWriteoffs].some(Boolean);

  useEffect(() => {
    const fetchListings = async () => {
      setLoading(true);
      const supabase = createClient();
      let query = supabase
        .from("listings")
        .select("*, listing_photos(*)")
        .in("status", showSold ? ["active", "sold"] : ["active"]);

      if (make) query = query.eq("make", make);
      if (body) query = query.eq("body_type", body);
      const conditionStatus = conditionFilters.find((c) => c.value === condition)?.status;
      if (conditionStatus) query = query.eq("vehicle_status", conditionStatus);
      if (dealsOnly) query = query.not("market_value", "is", null);
      if (natis) query = query.eq("natis_status", natis);
      if (hideWriteoffs) query = query.or("writeoff_status.is.null,writeoff_status.not.in.(repairable,parts_only)");
      if (saleType) query = query.eq("sale_type", saleType);
      if (swapOnly) query = query.eq("open_to_swap", true).eq("sale_type", "offers");
      if (location) query = query.eq("location", location);
      if (maxPrice) query = query.lte("asking_price", Number(maxPrice));

      if (sort === "price_asc") query = query.order("asking_price", { ascending: true });
      else if (sort === "price_desc") query = query.order("asking_price", { ascending: false });
      else query = query.order("ranked_at", { ascending: false });

      const { data } = await query.limit(120);
      let rows = (data as ListingWithPhotos[]) || [];
      if (sort === "discount") rows = [...rows].sort((a, b) => (discountPercent(b) ?? -1) - (discountPercent(a) ?? -1));
      // Paid "Featured" cars stay on top when sorting by newest
      setListings(sort === "newest" ? featuredFirst(rows) : rows);
      setLoading(false);
    };
    fetchListings();
  }, [make, body, condition, saleType, location, maxPrice, sort, showSold, dealsOnly, hideWriteoffs, natis, swapOnly]);

  const term = q.trim().toLowerCase();
  const filtered = listings.filter(
    (l) =>
      (!term || `${l.year} ${l.make} ${l.model} ${l.color} ${l.location}`.toLowerCase().includes(term)) &&
      (!dealsOnly || discountPercent(l) !== null)
  );

  const what = make ? `${make} cars` : body ? bodyPlural[body] : "Cars";
  const title = `${what} for sale in ${location || "Namibia"}`;

  return (
    <main className="max-w-[1320px] mx-auto px-4 sm:px-6 pt-5 pb-16 sm:pb-20">
      {/* Filters */}
      <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 sm:p-4">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <select value={make} onChange={(e) => setParam("make", e.target.value)} className={filterClass} aria-label="Make">
            <option value="">Any make</option>
            {carMakes.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
          <select value={body} onChange={(e) => setParam("body", e.target.value)} className={filterClass} aria-label="Body type">
            <option value="">Any body type</option>
            {(Object.keys(bodyTypeLabels) as BodyType[]).map((b) => (
              <option key={b} value={b}>{bodyTypeLabels[b]}</option>
            ))}
          </select>
          <select value={maxPrice} onChange={(e) => setParam("max", e.target.value)} className={filterClass} aria-label="Max price">
            <option value="">Any price</option>
            {priceSteps.map((p) => (
              <option key={p} value={String(p)}>Up to N${p.toLocaleString("en-US")}</option>
            ))}
          </select>
          <select value={location} onChange={(e) => setParam("location", e.target.value)} className={filterClass} aria-label="Town">
            <option value="">All of Namibia</option>
            {namibianTowns.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <select value={condition} onChange={(e) => setParam("type", e.target.value)} className={filterClass} aria-label="Condition">
            <option value="">Any condition</option>
            {conditionFilters.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
          <select value={sort} onChange={(e) => setParam("sort", e.target.value === "newest" ? "" : e.target.value)} className={filterClass} aria-label="Sort">
            <option value="newest">Newest first</option>
            <option value="discount">Biggest discount</option>
            <option value="price_asc">Lowest price</option>
            <option value="price_desc">Highest price</option>
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
          <label className={checkClass}>
            <input type="checkbox" className="w-4 h-4 accent-brand-600" checked={dealsOnly} onChange={(e) => setParam("deals", e.target.checked ? "1" : "")} />
            Below market
          </label>
          <label className={checkClass}>
            <input type="checkbox" className="w-4 h-4 accent-brand-600" checked={swapOnly} onChange={(e) => setParam("swap", e.target.checked ? "1" : "")} />
            Open to swaps
          </label>
          <button
            type="button"
            onClick={() => setMoreOpen((o) => !o)}
            aria-expanded={moreOpen}
            className="ml-auto inline-flex items-center gap-1.5 text-sm font-semibold text-stone-700 hover:text-ink py-1"
          >
            <SlidersHorizontal className="w-4 h-4" />
            More filters{moreCount ? ` (${moreCount})` : ""}
            <ChevronDown className={`w-4 h-4 transition-transform ${moreOpen ? "rotate-180" : ""}`} />
          </button>
        </div>

        {moreOpen && (
          <div className="mt-3 pt-3 border-t border-stone-200 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            <select value={natis} onChange={(e) => setParam("natis", e.target.value)} className={filterClass} aria-label="NaTIS status">
              <option value="">Any NaTIS</option>
              {(Object.keys(natisLabels) as NatisStatus[])
                .filter((n) => n !== "unknown")
                .map((n) => (
                  <option key={n} value={n}>{natisLabels[n].label}</option>
                ))}
            </select>
            <select value={saleType} onChange={(e) => setParam("sale", e.target.value)} className={filterClass} aria-label="How it's sold">
              <option value="">Any sale type</option>
              <option value="offers">Offers only</option>
              <option value="auction">Auctions only</option>
            </select>
            <label className={`${checkClass} md:col-span-1`}>
              <input type="checkbox" className="w-4 h-4 accent-brand-600" checked={hideWriteoffs} onChange={(e) => setParam("nowriteoff", e.target.checked ? "1" : "")} />
              Hide write-offs
            </label>
            <label className={checkClass}>
              <input type="checkbox" className="w-4 h-4 accent-brand-600" checked={showSold} onChange={(e) => setParam("sold", e.target.checked ? "1" : "")} />
              Show sold cars
            </label>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 mt-6 mb-5">
        <div>
          <h1 className="text-[20px] md:text-[26px] leading-tight font-bold text-ink">{title}</h1>
          <p className="mt-1 text-[13px] md:text-[15px] text-stone-500">
            {loading ? "Loading..." : `${filtered.length} car${filtered.length === 1 ? "" : "s"}`}
            {term && !loading && <> matching &ldquo;{q.trim()}&rdquo;</>}
            {" · "}Prices from private sellers. Every listing checked.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {anyFilter && (
            <button type="button" onClick={() => router.replace(pathname, { scroll: false })} className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-ink underline underline-offset-4">
              <X className="w-4 h-4" /> Clear filters
            </button>
          )}
          <SaveSearchButton
            filters={{
              make: make || null,
              model: q.trim() || null,
              max_price: maxPrice ? Number(maxPrice) : null,
              location: location || null,
              vehicle_status: conditionFilters.find((c) => c.value === condition)?.status || null,
              natis_status: (natis as NatisStatus) || null,
              sale_type: (saleType as "offers" | "auction") || null,
            }}
          />
        </div>
      </div>

      {!loading && filtered.length === 0 ? (
        <div className="text-center py-14 sm:py-20 border border-dashed border-stone-300 rounded-2xl">
          <p className="text-stone-500">No cars match your filters yet.</p>
        </div>
      ) : loading ? (
        <div className={cardGridClass}>
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i}>
              <div className="aspect-[4/3] rounded-2xl bg-stone-100 animate-pulse" />
              <div className="mt-3 h-4 w-3/4 rounded bg-stone-100 animate-pulse" />
              <div className="mt-2 h-4 w-1/2 rounded bg-stone-100 animate-pulse" />
            </div>
          ))}
        </div>
      ) : (
        <div className={cardGridClass}>
          {filtered.map((l) => (
            <ListingCard key={l.id} listing={l} />
          ))}
        </div>
      )}
    </main>
  );
}

export default function CarsPage() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      {/* Room for the fixed header (and its search bar on phones and tablets) */}
      <div className="pt-[138px] md:pt-[154px] lg:pt-20">
        <Suspense>
          <CategoryBar />
        </Suspense>
      </div>
      <Suspense>
        <BrowseCars />
      </Suspense>
      <Footer />
    </div>
  );
}
