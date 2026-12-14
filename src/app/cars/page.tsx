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

const chipBase =
  "h-9 sm:h-11 rounded-full border px-3.5 sm:px-4 text-[13px] sm:text-[15px] font-medium text-ink whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 has-[:focus-visible]:ring-2 focus-visible:ring-brand-500/50 has-[:focus-visible]:ring-brand-500/50";
const chipClass = (on: boolean) => `${chipBase} ${on ? "border-brand-600 bg-brand-50" : "border-stone-300 bg-white hover:border-ink"}`;
const panelSelect =
  "w-full h-11 rounded-xl border border-stone-300 bg-white px-3 text-[15px] text-ink focus:outline-none focus:ring-2 focus:ring-brand-500/40";

type Choice = { value: string; label: string };

/**
 * A filter button that opens the phone's own list of choices. The label is small,
 * but the real select on top of it keeps 16px text so iPhones don't zoom in on tap.
 */
function ChipSelect({ label, value, choices, onChange, className }: {
  label: string;
  value: string;
  choices: Choice[];
  onChange: (value: string) => void;
  className: string;
}) {
  const shown = choices.find((c) => c.value === value)?.label ?? choices[0].label;
  return (
    <div className={`relative inline-flex items-center gap-1.5 ${className}`}>
      <span aria-hidden>{shown}</span>
      <ChevronDown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-stone-500" aria-hidden />
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer text-base"
      >
        {choices.map((c) => (
          <option key={c.value} value={c.value}>{c.label}</option>
        ))}
      </select>
    </div>
  );
}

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

  const moreCount = [natis, saleType, condition, hideWriteoffs, showSold].filter(Boolean).length;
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
      {/* Filter buttons */}
      <div className="flex sm:flex-wrap items-center gap-2.5 -mx-4 px-4 sm:mx-0 sm:px-0 pb-5 overflow-x-auto sm:overflow-visible [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&>*]:shrink-0 border-b border-stone-200">
        <button
          type="button"
          onClick={() => setMoreOpen((o) => !o)}
          aria-expanded={moreOpen}
          className={`${chipClass(moreCount > 0)} inline-flex items-center gap-1.5 sm:gap-2 rounded-xl font-semibold`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          Filters{moreCount ? ` (${moreCount})` : ""}
        </button>
        <ChipSelect
          label="Make"
          value={make}
          onChange={(v) => setParam("make", v)}
          className={chipClass(!!make)}
          choices={[{ value: "", label: "Any make" }, ...carMakes.map((m) => ({ value: m, label: m }))]}
        />
        <ChipSelect
          label="Body type"
          value={body}
          onChange={(v) => setParam("body", v)}
          className={chipClass(!!body)}
          choices={[
            { value: "", label: "Any body type" },
            ...(Object.keys(bodyTypeLabels) as BodyType[]).map((b) => ({ value: b, label: bodyTypeLabels[b] })),
          ]}
        />
        <ChipSelect
          label="Max price"
          value={maxPrice}
          onChange={(v) => setParam("max", v)}
          className={chipClass(!!maxPrice)}
          choices={[
            { value: "", label: "Any price" },
            ...priceSteps.map((p) => ({ value: String(p), label: `Up to N$${p.toLocaleString("en-US")}` })),
          ]}
        />
        <ChipSelect
          label="Town"
          value={location}
          onChange={(v) => setParam("location", v)}
          className={chipClass(!!location)}
          choices={[{ value: "", label: "All of Namibia" }, ...namibianTowns.map((t) => ({ value: t, label: t }))]}
        />
        <button type="button" aria-pressed={dealsOnly} onClick={() => setParam("deals", dealsOnly ? "" : "1")} className={chipClass(dealsOnly)}>
          Below market
        </button>
        <button type="button" aria-pressed={swapOnly} onClick={() => setParam("swap", swapOnly ? "" : "1")} className={chipClass(swapOnly)}>
          Open to swaps
        </button>
        <div className="ml-auto flex items-center gap-2">
          <span className="text-[13px] sm:text-[15px] text-stone-500" aria-hidden>Sort</span>
          <ChipSelect
            label="Sort"
            value={sort}
            onChange={(v) => setParam("sort", v === "newest" ? "" : v)}
            className={`${chipBase} rounded-xl border-stone-300 bg-white font-semibold`}
            choices={[
              { value: "newest", label: "Newest first" },
              { value: "discount", label: "Biggest discount" },
              { value: "price_asc", label: "Lowest price" },
              { value: "price_desc", label: "Highest price" },
            ]}
          />
        </div>
      </div>

      {moreOpen && (
        <div className="mt-4 rounded-2xl border border-stone-200 p-4 sm:p-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-sm font-semibold text-ink">
            Condition
            <select value={condition} onChange={(e) => setParam("type", e.target.value)} className={`${panelSelect} mt-1.5 font-normal`}>
              <option value="">Any condition</option>
              {conditionFilters.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </label>
          <label className="text-sm font-semibold text-ink">
            NaTIS status
            <select value={natis} onChange={(e) => setParam("natis", e.target.value)} className={`${panelSelect} mt-1.5 font-normal`}>
              <option value="">Any NaTIS status</option>
              {(Object.keys(natisLabels) as NatisStatus[])
                .filter((n) => n !== "unknown")
                .map((n) => (
                  <option key={n} value={n}>{natisLabels[n].label}</option>
                ))}
            </select>
          </label>
          <label className="text-sm font-semibold text-ink">
            How it&apos;s sold
            <select value={saleType} onChange={(e) => setParam("sale", e.target.value)} className={`${panelSelect} mt-1.5 font-normal`}>
              <option value="">Offers & auctions</option>
              <option value="offers">Offers only</option>
              <option value="auction">Auctions only</option>
            </select>
          </label>
          <div className="flex flex-col justify-end gap-2 text-[15px] text-ink">
            <label className="flex items-center gap-2.5 cursor-pointer min-h-8">
              <input type="checkbox" className="w-[18px] h-[18px] accent-brand-600" checked={hideWriteoffs} onChange={(e) => setParam("nowriteoff", e.target.checked ? "1" : "")} />
              Hide write-offs
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer min-h-8">
              <input type="checkbox" className="w-[18px] h-[18px] accent-brand-600" checked={showSold} onChange={(e) => setParam("sold", e.target.checked ? "1" : "")} />
              Show sold cars
            </label>
          </div>
        </div>
      )}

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
              <div className="aspect-square rounded-2xl bg-stone-100 animate-pulse" />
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
