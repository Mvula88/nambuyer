import Link from "next/link";
import { Wrench } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { partConditionLabels, partsTitle } from "@/lib/parts";
import { PartsListingFull } from "@/types";

/** A stripping car or single part in the Parts search results. `part` highlights the part the buyer searched for. */
export default function PartsCard({ listing, part }: { listing: PartsListingFull; part?: string }) {
  const photo = [...(listing.parts_photos || [])].sort((a, b) => a.position - b.position)[0];
  const items = [...(listing.parts_items || [])].sort((a, b) => a.position - b.position);
  const available = items.filter((i) => i.available);
  const match = part ? available.find((i) => i.part_key === part) : undefined;
  const stripping = listing.kind === "stripping";
  const title = partsTitle(listing, items);

  return (
    <Link
      href={`/parts/${listing.id}`}
      className="group block bg-white rounded-xl border border-stone-200 hover:border-stone-300 overflow-hidden hover:shadow-sm transition-all"
    >
      <div className="relative aspect-[4/3] bg-stone-100">
        {photo ? (
          <img src={photo.photo_url} alt={title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-stone-300 text-sm">No photo</div>
        )}
        <div className="absolute top-3 left-3 right-3 flex flex-wrap gap-1.5">
          {stripping ? (
            <span className="bg-stone-900 text-lime-300 text-[11px] font-semibold px-2 py-0.5 rounded inline-flex items-center gap-1">
              <Wrench className="w-3 h-3" />
              Stripping for parts
            </span>
          ) : (
            <span className="bg-white/95 text-stone-800 text-[11px] font-semibold px-2 py-0.5 rounded">Single part</span>
          )}
        </div>
      </div>

      <div className="p-4">
        <h3 className="font-semibold text-stone-900 truncate">{title}</h3>
        <p className="text-xs text-stone-500 mt-0.5 truncate">
          {stripping
            ? [listing.engine, listing.transmission, listing.location].filter(Boolean).join(" · ")
            : [listing.part_condition ? partConditionLabels[listing.part_condition] : null, listing.location].filter(Boolean).join(" · ")}
        </p>

        <div className="mt-3">
          {match ? (
            <p className="text-sm font-semibold text-brand-700">
              {match.label} available{match.price != null ? ` · ${formatCurrency(match.price)}` : " · ask for a quote"}
            </p>
          ) : stripping ? (
            <p className="text-sm text-stone-700">
              <span className="font-semibold">{available.length}</span> part{available.length === 1 ? "" : "s"} available
            </p>
          ) : (
            <p className="font-display text-lg font-bold text-stone-900 tabular-nums">
              {items[0]?.price != null ? formatCurrency(items[0].price) : <span className="text-sm font-semibold">Ask for a quote</span>}
            </p>
          )}
        </div>
      </div>
    </Link>
  );
}
