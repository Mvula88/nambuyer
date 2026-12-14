import Link from "next/link";
import { ListingWithPhotos } from "@/types";
import SaveCarButton from "@/components/SaveCarButton";
import {
  discountPercent,
  formatCurrency,
  isFeatured,
  isUrgent,
  isWriteoff,
  listingTitle,
  timeLeft,
  vehicleStatusLabels,
} from "@/lib/utils";

/** The one label shown on the photo: the most useful thing to know first. */
function photoLabel(l: ListingWithPhotos, discount: number | null): { text: string; short?: string; tone: "brand" | "red" | "plain" } | null {
  if (isFeatured(l)) return { text: "Featured", tone: "brand" };
  if (isUrgent(l)) return { text: "Urgent sale", tone: "red" };
  if (discount) return { text: `${discount}% below market`, short: `${discount}% off`, tone: "plain" };
  if (l.sale_type === "auction") return { text: "Auction", tone: "plain" };
  if (l.papers_status === "verified") return { text: "Papers checked", tone: "plain" };
  if (l.open_to_swap && l.sale_type === "offers") return { text: "Open to swaps", tone: "plain" };
  return null;
}

/** The grid every list of car cards uses: one big card per row on small phones, up to five on wide screens */
export const cardGridClass =
  "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-3 sm:gap-x-5 gap-y-7 sm:gap-y-9";

const toneClass = {
  brand: "bg-brand-600 text-white",
  red: "bg-red-600 text-white",
  plain: "bg-white text-ink",
};

export default function ListingCard({ listing }: { listing: ListingWithPhotos }) {
  const photo = [...(listing.listing_photos || [])].sort((a, b) => a.position - b.position)[0];
  const discount = discountPercent(listing);
  const sold = listing.status === "sold";
  const label = sold ? null : photoLabel(listing, discount);

  // Condition and warnings go in the grey line, so buyers see them before they open the car
  const facts = [
    `${listing.mileage.toLocaleString()} km`,
    listing.transmission === "automatic" ? "Auto" : "Manual",
    listing.vehicle_status !== "used" ? vehicleStatusLabels[listing.vehicle_status] : null,
    isWriteoff(listing) ? "Write-off" : null,
    listing.natis_status === "deregistered" ? "Deregistered" : null,
    listing.natis_status === "rebuilt" ? "Built-up" : null,
  ].filter(Boolean);

  return (
    <div className="group relative">
      <Link href={`/cars/${listing.id}`} className="block">
        <div className="relative aspect-square rounded-xl sm:rounded-2xl overflow-hidden bg-stone-100">
          {photo ? (
            <img
              src={photo.photo_url}
              alt={listingTitle(listing)}
              loading="lazy"
              className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${sold ? "grayscale" : ""}`}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-stone-400 text-sm">No photo</div>
          )}
          {label && (
            <span
              className={`absolute top-2.5 left-2.5 sm:top-3 sm:left-3 max-w-[calc(100%-3.75rem)] truncate text-xs sm:text-[13px] font-semibold px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full shadow-sm ${toneClass[label.tone]}`}
            >
              {label.short ? (
                <>
                  <span className="sm:hidden">{label.short}</span>
                  <span className="hidden sm:inline">{label.text}</span>
                </>
              ) : (
                label.text
              )}
            </span>
          )}
          {sold && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/55">
              <span className="text-ink text-sm font-bold tracking-widest bg-white px-3 py-1 rounded-full">SOLD</span>
            </div>
          )}
        </div>

        <div className="mt-3">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-[15px] sm:text-base font-bold text-ink truncate">{listingTitle(listing)}</h3>
            <span className="hidden sm:inline shrink-0 text-sm text-stone-500">{listing.location}</span>
          </div>
          <p className="sm:hidden mt-0.5 text-sm text-stone-500 truncate">{listing.location}</p>
          <p className="mt-0.5 text-sm sm:text-[15px] text-stone-500 truncate">{facts.join(" · ")}</p>
          {listing.sale_type === "auction" ? (
            <p className="mt-1.5 text-[15px] text-ink">
              {listing.highest_bid ? (
                <>
                  <span className="font-bold tabular-nums">{formatCurrency(listing.highest_bid)}</span>{" "}
                  <span className="text-stone-500">top bid</span>
                </>
              ) : (
                <>
                  <span className="font-bold tabular-nums">{formatCurrency(listing.asking_price)}</span>{" "}
                  <span className="text-stone-500">· no bids yet</span>
                </>
              )}
              {listing.auction_ends_at && !sold && <span className="text-stone-500"> · {timeLeft(listing.auction_ends_at)}</span>}
            </p>
          ) : (
            <p className="mt-1.5 text-ink">
              <span className="font-bold tabular-nums">{formatCurrency(listing.asking_price)}</span>
              {listing.market_value && discount && (
                <>
                  {" "}
                  <span className="hidden sm:inline text-sm text-stone-500 line-through tabular-nums">{formatCurrency(listing.market_value)}</span>{" "}
                  <span className="text-sm font-bold text-brand-700">-{discount}%</span>
                </>
              )}
            </p>
          )}
        </div>
      </Link>
      {!sold && <SaveCarButton listingId={listing.id} className="absolute top-0.5 right-0.5 sm:top-1.5 sm:right-1.5" />}
    </div>
  );
}
