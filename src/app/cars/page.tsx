"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ListingCard from "@/components/ListingCard";
import { createClient } from "@/lib/supabase-client";
import { carMakes, conditionFilters, discountPercent, featuredFirst, namibianTowns, natisChoices, natisLabels } from "@/lib/utils";
import SaveSearchButton from "@/components/SaveSearchButton";
import { ListingWithPhotos, NatisStatus } from "@/types";

const filterClass =
  "bg-white border border-stone-200 rounded-lg px-3 py-2.5 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500/40";

function BrowseCars() {
  const searchParams = useSearchParams();
  const [listings, setListings] = useState<ListingWithPhotos[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get("q") || "");
  const [make, setMake] = useState(searchParams.get("make") || "");
  const [condition, setCondition] = useState(searchParams.get("type") || "");
  const [saleType, setSaleType] = useState(searchParams.get("sale") || "");
  const [location, setLocation] = useState(searchParams.get("location") || "");
  const [dealsOnly, setDealsOnly] = useState(searchParams.get("deals") === "1");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState("newest");
  const [showSold, setShowSold] = useState(false);
  const [hideWriteoffs, setHideWriteoffs] = useState(false);
  const [natis, setNatis] = useState(searchParams.get("natis") || "");
  const [swapOnly, setSwapOnly] = useState(searchParams.get("swap") === "1");
  // Phones: filters start collapsed so the results are visible straight away
  const [showFilters, setShowFilters] = useState(false);
  const activeFilters = [make, condition, natis, saleType, location, maxPrice, dealsOnly, hideWriteoffs, showSold, swapOnly].filter(Boolean).length;

  useEffect(() => {
    const fetchListings = async () => {
      setLoading(true);
      const supabase = createClient();
      let query = supabase
        .from("listings")
        .select("*, listing_photos(*)")
        .in("status", showSold ? ["active", "sold"] : ["active"]);

      if (make) query = query.eq("make", make);
      const conditionStatus = conditionFilters.find((c) => c.value === condition)?.status;
      if (conditionStatus) query = query.eq("vehicle_status", conditionStatus);
      if (dealsOnly) query = query.not("market_value", "is", null);
      if (natis) query = natis === "used" ? query.in("natis_status", ["new", "used"]) : query.eq("natis_status", natis);
      if (hideWriteoffs) query = query.or("writeoff_status.is.null,writeoff_status.not.in.(repairable,parts_only)");
      if (saleType) query = query.eq("sale_type", saleType);
      if (swapOnly) query = query.eq("open_to_swap", true).eq("sale_type", "offers");
      if (location) query = query.eq("location", location);
      if (maxPrice) query = query.lte("asking_price", Number(maxPrice));

      if (sort === "price_asc") query = query.order("asking_price", { ascending: true });
      else if (sort === "price_desc") query = query.order("asking_price", { ascending: false });
      else query = query.order("ranked_at", { ascending: false });

      const { data } = await query.limit(120);
      const rows = (data as ListingWithPhotos[]) || [];
      // Paid "Featured" cars stay on top when sorting by newest
      setListings(sort === "newest" ? featuredFirst(rows) : rows);
      setLoading(false);
    };
    fetchListings();
  }, [make, condition, saleType, location, maxPrice, sort, showSold, dealsOnly, hideWriteoffs, natis, swapOnly]);

  const term = search.trim().toLowerCase();
  const filtered = listings.filter(
    (l) =>
      (!term || `${l.year} ${l.make} ${l.model} ${l.color}`.toLowerCase().includes(term)) &&
      (!dealsOnly || discountPercent(l) !== null)
  );

  return (
    <main className="pt-24 sm:pt-28 pb-14 sm:pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-4 sm:mb-6">
          <h1 className="text-2xl md:text-3xl font-bold text-stone-900 tracking-tight">Bargain & damaged cars</h1>
          <p className="mt-1 text-stone-500 text-sm">Below-market deals from sellers across Namibia. Make an offer or bid.</p>
        </div>

        <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 sm:p-4 mb-4 sm:mb-6 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
          <div className="col-span-2 flex gap-2 md:contents">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search model, year..."
              className={`${filterClass} col-span-2 min-w-0 flex-1`}
            />
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              aria-expanded={showFilters}
              className="md:hidden shrink-0 px-4 rounded-lg border border-stone-300 bg-white text-sm font-semibold text-stone-900"
            >
              {showFilters ? "Hide filters" : `Filters${activeFilters ? ` (${activeFilters})` : ""}`}
            </button>
          </div>
          <div className={showFilters ? "contents" : "hidden md:contents"}>
            <select value={make} onChange={(e) => setMake(e.target.value)} className={filterClass}>
              <option value="">All makes</option>
              {carMakes.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <select value={condition} onChange={(e) => setCondition(e.target.value)} className={filterClass}>
              <option value="">Any condition</option>
              {conditionFilters.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
            <select value={natis} onChange={(e) => setNatis(e.target.value)} className={filterClass} aria-label="NaTIS status">
              <option value="">Any NaTIS status</option>
              {natisChoices
                .filter((n) => n !== "unknown")
                .map((n) => (
                  <option key={n} value={n}>
                    NaTIS: {natisLabels[n].label}
                  </option>
                ))}
            </select>
            <select value={saleType} onChange={(e) => setSaleType(e.target.value)} className={filterClass}>
              <option value="">Offers & auctions</option>
              <option value="offers">Offers only</option>
              <option value="auction">Auctions only</option>
            </select>
            <select value={location} onChange={(e) => setLocation(e.target.value)} className={filterClass}>
              <option value="">All of Namibia</option>
              {namibianTowns.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <input
              type="number"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Max price N$"
              className={filterClass}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 text-sm">
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-stone-500">
              {loading ? "Loading..." : `${filtered.length} car${filtered.length === 1 ? "" : "s"}`}
            </p>
            <SaveSearchButton
              filters={{
                make: make || null,
                model: search.trim() || null,
                max_price: maxPrice ? Number(maxPrice) : null,
                location: location || null,
                vehicle_status: conditionFilters.find((c) => c.value === condition)?.status || null,
                natis_status: (natis as NatisStatus) || null,
                sale_type: (saleType as "offers" | "auction") || null,
              }}
            />
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <div className={`${showFilters ? "flex" : "hidden md:flex"} flex-wrap items-center gap-x-4 gap-y-2`}>
              <label className="flex items-center gap-2 text-stone-600 cursor-pointer">
                <input type="checkbox" checked={dealsOnly} onChange={(e) => setDealsOnly(e.target.checked)} />
                Below market only
              </label>
              <label className="flex items-center gap-2 text-stone-600 cursor-pointer">
                <input type="checkbox" checked={swapOnly} onChange={(e) => setSwapOnly(e.target.checked)} />
                Open to swaps
              </label>
              <label className="flex items-center gap-2 text-stone-600 cursor-pointer">
                <input type="checkbox" checked={hideWriteoffs} onChange={(e) => setHideWriteoffs(e.target.checked)} />
                Hide write-offs
              </label>
              <label className="flex items-center gap-2 text-stone-600 cursor-pointer">
                <input type="checkbox" checked={showSold} onChange={(e) => setShowSold(e.target.checked)} />
                Show sold
              </label>
            </div>
            <select value={sort} onChange={(e) => setSort(e.target.value)} className={filterClass}>
              <option value="newest">Newest first</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
            </select>
          </div>
        </div>

        {!loading && filtered.length === 0 ? (
          <div className="text-center py-14 sm:py-20 border border-dashed border-stone-200 rounded-xl">
            <p className="text-stone-500">No cars match your filters yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
            {filtered.map((l) => (
              <ListingCard key={l.id} listing={l} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

export default function CarsPage() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <Suspense>
        <BrowseCars />
      </Suspense>
      <Footer />
    </div>
  );
}
