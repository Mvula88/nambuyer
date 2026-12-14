"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase-client";
import { formatCurrency, formatDate, listingTitle } from "@/lib/utils";
import { ListingWithPhotos } from "@/types";

type ScrapLead = ListingWithPhotos & { seller: { full_name: string } | null; phone: string | null };

const tabs = [
  { key: "pending", label: "Open" },
  { key: "sold", label: "Deal done" },
  { key: "rejected", label: "Not interested" },
] as const;

export default function AdminScrapPage() {
  const [tab, setTab] = useState<(typeof tabs)[number]["key"]>("pending");
  const [leads, setLeads] = useState<ScrapLead[] | null>(null);

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from("listings")
        .select("*, listing_photos(*), seller:profiles!listings_seller_id_fkey(full_name)")
        .eq("vehicle_status", "end_of_life")
        .eq("status", tab)
        .order("created_at", { ascending: tab !== "pending" ? false : true });
      const rows = (data as ScrapLead[]) || [];
      const ids = [...new Set(rows.map((r) => r.seller_id))];
      const { data: contacts } = ids.length
        ? await supabase.from("profile_contacts").select("user_id, phone").in("user_id", ids)
        : { data: [] as { user_id: string; phone: string | null }[] };
      setLeads(rows.map((r) => ({ ...r, phone: contacts?.find((c) => c.user_id === r.seller_id)?.phone || null })));
    };
    load();
  }, [tab]);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-[22px] md:text-[28px] font-bold text-stone-900">Scrap cars</h1>
        <p className="text-stone-500 text-sm mt-1">
          End-of-life cars sent in by owners. Private: never shown to buyers. Call the owner, then buy the car or pass it to a
          scrap yard.
        </p>
      </div>

      <div className="flex gap-1 border-b border-stone-200 mb-4">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => {
              setLeads(null);
              setTab(t.key);
            }}
            className={`shrink-0 whitespace-nowrap px-3 sm:px-4 py-2.5 text-sm font-medium border-b-2 -mb-px ${
              tab === t.key ? "border-brand-600 text-brand-600" : "border-transparent text-stone-500 hover:text-stone-900"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {leads === null ? (
        <p className="text-stone-400">Loading...</p>
      ) : leads.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center text-stone-400">No scrap cars here.</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {leads.map((l) => {
            const cover = [...l.listing_photos].sort((a, b) => a.position - b.position)[0];
            return (
              <div key={l.id} className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm flex gap-3 sm:gap-4">
                <div className="w-20 h-20 sm:w-28 sm:h-24 shrink-0 rounded-lg overflow-hidden bg-stone-100">
                  {cover && <img src={cover.photo_url} alt="" className="w-full h-full object-cover" />}
                </div>
                <div className="flex-1 min-w-0 text-sm break-words">
                  <Link href={`/admin/listings/${l.id}`} className="font-semibold text-brand-600 hover:text-brand-700">
                    {listingTitle(l)}
                  </Link>
                  <p className="text-stone-600">
                    {l.location} · asks <span className="font-semibold text-stone-900">{formatCurrency(l.asking_price)}</span>
                  </p>
                  <p className="text-xs mt-1">
                    <span className={l.is_drivable ? "text-brand-700" : "text-red-600"}>{l.is_drivable ? "Runs" : "Does not run"}</span>
                    {" · "}
                    <span className={l.has_papers ? "text-brand-700" : "text-red-600"}>{l.has_papers ? "Has papers" : "No papers"}</span>
                  </p>
                  <p className="text-xs text-stone-400 mt-1">
                    {l.seller?.full_name || "Owner"} · {formatDate(l.created_at)}
                  </p>
                  {l.phone && (
                    <a href={`tel:${l.phone}`} className="inline-block py-2 sm:py-0 text-xs font-medium text-brand-600">
                      Call {l.phone}
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
