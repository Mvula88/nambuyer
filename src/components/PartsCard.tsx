import Link from "next/link";
import { formatCurrency } from "@/lib/utils";
import { partConditionLabels, partsTitle } from "@/lib/parts";
import { PartsListingFull } from "@/types";

/**
 * A stripping car or single part in the Parts search results, in the same style as the car cards.
 * `part` highlights the part the buyer searched for.
 */
export default function PartsCard({ listing, part }: { listing: PartsListingFull; part?: string }) {
  const photo = [...(listing.parts_photos || [])].sort((a, b) => a.position - b.position)[0];
  const items = [...(listing.parts_items || [])].sort((a, b) => a.position - b.position);
  const available = items.filter((i) => i.available);
  const match = part ? available.find((i) => i.part_key === part) : undefined;
  const stripping = listing.kind === "stripping";
  const title = partsTitle(listing, items);
  const facts = stripping
    ? [listing.engine, listing.transmission === "automatic" ? "Auto" : listing.transmission === "manual" ? "Manual" : null]
    : [listing.part_condition ? partConditionLabels[listing.part_condition] : null];

  return (
    <Link href={`/parts/${listing.id}`} className="group block">
      <div className="relative aspect-[4/3] rounded-xl sm:rounded-2xl overflow-hidden bg-stone-100">
        {photo ? (
          <img
            src={photo.photo_url}
            alt={title}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-stone-400 text-sm">No photo</div>
        )}
        <span
          className={`absolute top-2.5 left-2.5 sm:top-3 sm:left-3 max-w-[calc(100%-1.25rem)] truncate text-xs sm:text-[13px] font-semibold px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full shadow-sm ${
            stripping ? "bg-ink text-white" : "bg-white text-ink"
          }`}
        >
          {stripping ? "Stripping for parts" : "Single part"}
        </span>
      </div>

      <div className="mt-3">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-[15px] sm:text-base font-bold text-ink truncate">{title}</h3>
          <span className="hidden sm:inline shrink-0 text-sm text-stone-500">{listing.location}</span>
        </div>
        <p className="sm:hidden mt-0.5 text-sm text-stone-500 truncate">{listing.location}</p>
        {facts.some(Boolean) && <p className="mt-0.5 text-sm sm:text-[15px] text-stone-500 truncate">{facts.filter(Boolean).join(" · ")}</p>}
        {match ? (
          <p className="mt-1.5 text-[15px] text-ink truncate">
            <span className="font-bold">{match.label}</span>{" "}
            <span className="text-stone-500">· {match.price != null ? formatCurrency(match.price) : "ask for a quote"}</span>
          </p>
        ) : stripping ? (
          <p className="mt-1.5 text-[15px] text-ink">
            <span className="font-bold tabular-nums">{available.length}</span>{" "}
            <span className="text-stone-500">part{available.length === 1 ? "" : "s"} available</span>
          </p>
        ) : (
          <p className="mt-1.5 text-ink">
            {items[0]?.price != null ? (
              <span className="font-bold tabular-nums">{formatCurrency(items[0].price)}</span>
            ) : (
              <span className="text-[15px] text-stone-500">Ask for a quote</span>
            )}
          </p>
        )}
      </div>
    </Link>
  );
}
