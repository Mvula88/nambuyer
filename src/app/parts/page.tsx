"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PartsCard from "@/components/PartsCard";
import { createClient } from "@/lib/supabase-client";
import { useAuth } from "@/lib/useAuth";
import { carMakes, namibianTowns } from "@/lib/utils";
import { modelMatches, partGroups, partLabel, townDistance, yearMatches } from "@/lib/parts";
import { PartsListingFull } from "@/types";

const filterClass =
  "bg-white border border-stone-200 rounded-lg px-3 py-2.5 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500/40";

function PartsSearch() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { profile } = useAuth();
  const [listings, setListings] = useState<PartsListingFull[]>([]);
  const [loading, setLoading] = useState(true);
  const [make, setMake] = useState(searchParams.get("make") || "");
  const [model, setModel] = useState(searchParams.get("model") || "");
  const [year, setYear] = useState(searchParams.get("year") || "");
  const [part, setPart] = useState(searchParams.get("part") || "");
  const [kind, setKind] = useState(searchParams.get("kind") || "");
  const [town, setTown] = useState(searchParams.get("town") || "");
  const [townTouched, setTownTouched] = useState(!!searchParams.get("town"));

  // Nearest first: start from the buyer's own town
  const myTown = townTouched ? town : town || profile?.location || "";

  useEffect(() => {
    createClient()
      .from("parts_listings")
      .select("*, parts_items(*), parts_photos(*)")
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(500)
      .then(({ data }) => {
        setListings((data as PartsListingFull[]) || []);
        setLoading(false);
      });
  }, []);

  // Keep the search in the address bar, so it can be shared
  useEffect(() => {
    const q = new URLSearchParams();
    if (make) q.set("make", make);
    if (model.trim()) q.set("model", model.trim());
    if (year) q.set("year", year);
    if (part) q.set("part", part);
    if (kind) q.set("kind", kind);
    if (townTouched && town) q.set("town", town);
    const qs = q.toString();
    router.replace(qs ? `/parts?${qs}` : "/parts", { scroll: false });
  }, [make, model, year, part, kind, town, townTouched, router]);

  const results = useMemo(() => {
    const y = year ? Number(year) : null;
    return listings
      .filter(
        (l) =>
          (!kind || l.kind === kind) &&
          (!make || l.make === make) &&
          modelMatches(l.model, model) &&
          yearMatches(l, y) &&
          (!part || l.parts_items.some((i) => i.part_key === part && i.available))
      )
      .map((l, i) => ({ l, i, d: townDistance(myTown, l.location) }))
      .sort((a, b) => a.d - b.d || a.i - b.i)
      .map((r) => r.l);
  }, [listings, kind, make, model, year, part, myTown]);

  const searching = !!(make || model.trim() || year || part);
  const currentYear = new Date().getFullYear();

  return (
    <main className="pt-24 sm:pt-28 pb-14 sm:pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-4 sm:mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-stone-900 tracking-tight">Car parts</h1>
            <p className="mt-1 text-stone-500 text-sm">
              Cars being stripped for parts and single parts from sellers across Namibia. Pick your car and the part you need.
            </p>
          </div>
          <Link href="/parts/new" className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold">
            List parts
          </Link>
        </div>

        <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 sm:p-4 mb-4 sm:mb-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <select value={make} onChange={(e) => setMake(e.target.value)} className={filterClass} aria-label="Make">
            <option value="">Any make</option>
            {carMakes.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            placeholder="Model, e.g. Polo"
            className={`${filterClass} min-w-0`}
            aria-label="Model"
          />
          <input
            type="number"
            inputMode="numeric"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            placeholder="Year"
            min={1950}
            max={currentYear + 1}
            className={`${filterClass} min-w-0`}
            aria-label="Year"
          />
          <select value={part} onChange={(e) => setPart(e.target.value)} className={filterClass} aria-label="Part">
            <option value="">Any part</option>
            {partGroups.map((g) => (
              <optgroup key={g.name} label={g.name}>
                {g.parts.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <select
            value={myTown}
            onChange={(e) => {
              setTown(e.target.value);
              setTownTouched(true);
            }}
            className={filterClass}
            aria-label="Your town"
          >
            <option value="">Your town (nearest first)</option>
            {namibianTowns.map((t) => (
              <option key={t} value={t}>
                Near {t}
              </option>
            ))}
          </select>
          <select value={kind} onChange={(e) => setKind(e.target.value)} className={filterClass} aria-label="Type">
            <option value="">Stripping cars & parts</option>
            <option value="stripping">Stripping cars only</option>
            <option value="part">Single parts only</option>
          </select>
        </div>

        <p className="text-sm text-stone-500 mb-4">
          {loading
            ? "Loading..."
            : `${results.length} result${results.length === 1 ? "" : "s"}${part ? ` with ${partLabel(part).toLowerCase()} available` : ""}`}
        </p>

        {!loading && results.length === 0 ? (
          <div className="text-center py-14 sm:py-20 border border-dashed border-stone-200 rounded-xl px-4">
            <p className="text-stone-700 font-medium">{searching ? "No match yet." : "No parts listed yet."}</p>
            <p className="text-stone-500 text-sm mt-1">
              {searching
                ? "New stripping cars and parts are added all the time. Try another year or model, or check again soon."
                : "Stripping a car or have a spare part? List it free."}
            </p>
            <Link href="/parts/new" className="inline-block mt-4 text-sm font-semibold text-brand-600 hover:text-brand-700">
              List parts free →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
            {results.map((l) => (
              <PartsCard key={l.id} listing={l} part={part || undefined} />
            ))}
          </div>
        )}

        <p className="mt-8 text-xs text-stone-500">
          Parts sellers are contacted directly by WhatsApp or phone. Pay when you collect the part. Never pay a deposit up
          front.
        </p>
      </div>
    </main>
  );
}

export default function PartsPage() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <Suspense>
        <PartsSearch />
      </Suspense>
      <Footer />
    </div>
  );
}
