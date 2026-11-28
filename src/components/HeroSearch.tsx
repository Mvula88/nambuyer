"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CarFront, ChevronDown, MapPin, Search } from "lucide-react";
import { conditionFilters, namibianTowns } from "@/lib/utils";

/** The search bar under the home page hero. Sends people to /cars with filters. */
export default function HeroSearch() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [location, setLocation] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (type) params.set("type", type);
    if (location) params.set("location", location);
    router.push(`/cars${params.toString() ? `?${params}` : ""}`);
  };

  const selectClass =
    "w-full appearance-none bg-transparent pl-10 pr-9 py-3 text-[15px] text-ink focus:outline-none cursor-pointer";

  return (
    <form
      onSubmit={submit}
      className="bg-white rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.06)] p-3 flex flex-col md:flex-row gap-3 md:items-center"
    >
      <div className="flex-1 flex flex-col md:flex-row md:items-center border border-stone-200 rounded-xl md:divide-x divide-stone-200">
        <label className="relative flex-[1.6] flex items-center">
          <Search className="absolute left-4 w-5 h-5 text-ink" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by make, model or keyword..."
            className="w-full bg-transparent pl-12 pr-4 py-3 text-[15px] text-ink placeholder-stone-500 focus:outline-none"
          />
        </label>
        <label className="relative flex-1 flex items-center border-t md:border-t-0 border-stone-200">
          <CarFront className="absolute left-4 w-5 h-5 text-ink pointer-events-none" />
          <select value={type} onChange={(e) => setType(e.target.value)} className={`${selectClass} pl-12`}>
            <option value="">Condition (Any)</option>
            {conditionFilters.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-4 w-4 h-4 text-ink pointer-events-none" />
        </label>
        <label className="relative flex-1 flex items-center border-t md:border-t-0 border-stone-200">
          <MapPin className="absolute left-4 w-5 h-5 text-ink pointer-events-none" />
          <select value={location} onChange={(e) => setLocation(e.target.value)} className={`${selectClass} pl-12`}>
            <option value="">Location (Any)</option>
            {namibianTowns.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-4 w-4 h-4 text-ink pointer-events-none" />
        </label>
      </div>
      <button
        type="submit"
        className="md:w-52 py-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-[15px] transition-colors"
      >
        Search Cars
      </button>
    </form>
  );
}
