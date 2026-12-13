import Link from "next/link";
import { ListingWithPhotos } from "@/types";
import { BadgeCheck } from "lucide-react";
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

export default function ListingCard({ listing }: { listing: ListingWithPhotos }) {
  const photo = [...(listing.listing_photos || [])].sort((a, b) => a.position - b.position)[0];
  const discount = discountPercent(listing);
  const sold = listing.status === "sold";
  const featured = !sold && isFeatured(listing);
  const urgent = !sold && isUrgent(listing);

  return (
    <Link
      href={`/cars/${listing.id}`}
      className={`group block bg-white rounded-xl border overflow-hidden hover:shadow-sm transition-all ${
        featured ? "border-brand-500 ring-1 ring-brand-500" : "border-stone-200 hover:border-stone-300"
      }`}
    >
      <div className="relative aspect-[4/3] bg-stone-100">
        {photo ? (
          <img
            src={photo.photo_url}
            alt={listingTitle(listing)}
            className={`w-full h-full object-cover ${sold ? "grayscale" : ""}`}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-stone-300 text-sm">No photo</div>
        )}
        <div className="absolute top-3 left-3 right-3 flex flex-wrap gap-1.5">
          {featured && (
            <span className="bg-brand-600 text-white text-[11px] font-semibold px-2 py-0.5 rounded">Featured</span>
          )}
          {urgent && <span className="bg-red-600 text-white text-[11px] font-semibold px-2 py-0.5 rounded">Urgent sale</span>}
          {!sold && listing.open_to_swap && listing.sale_type === "offers" && (
            <span className="bg-stone-900 text-lime-300 text-[11px] font-semibold px-2 py-0.5 rounded">Swap considered</span>
          )}
          {listing.natis_status === "deregistered" && (
            <span className="bg-amber-500 text-white text-[11px] font-medium px-2 py-0.5 rounded">Deregistered</span>
          )}
          {listing.natis_status === "rebuilt" && (
            <span className="bg-white/95 text-stone-800 text-[11px] font-medium px-2 py-0.5 rounded">Built-up</span>
          )}
          {isWriteoff(listing) && (
            <span className="bg-stone-900/85 text-white text-[11px] font-medium px-2 py-0.5 rounded">Write-off</span>
          )}
          {listing.vehicle_status === "mechanical" && (
            <span className="bg-white/95 text-stone-800 text-[11px] font-medium px-2 py-0.5 rounded">Mechanical issues</span>
          )}
          {listing.vehicle_status === "accident_damaged" && (
            <span className="bg-white/95 text-stone-800 text-[11px] font-medium px-2 py-0.5 rounded">Damaged</span>
          )}
          {listing.sale_type === "auction" && (
            <span className="bg-white/95 text-stone-800 text-[11px] font-medium px-2 py-0.5 rounded">Auction</span>
          )}
          {discount && (
            <span className="bg-fresh-300 text-brand-900 text-[11px] font-semibold px-2 py-0.5 rounded">
              {discount}% below market
            </span>
          )}
        </div>
        {sold && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/60">
            <span className="text-stone-900 text-sm font-semibold tracking-widest bg-white px-3 py-1 rounded">SOLD</span>
          </div>
        )}
      </div>

      <div className="p-4">
        <h3 className="font-semibold text-stone-900 truncate">{listingTitle(listing)}</h3>
        {listing.papers_status === "verified" && (
          <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-brand-700">
            <BadgeCheck className="w-3.5 h-3.5" />
            Papers checked
          </p>
        )}
        <p className="text-xs text-stone-500 mt-0.5">
          {listing.mileage.toLocaleString()} km · {listing.transmission} · {listing.location}
        </p>

        <div className="mt-3 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <p className="font-display text-lg font-bold text-stone-900 tabular-nums">{formatCurrency(listing.asking_price)}</p>
            {listing.market_value && discount && (
              <p className="text-xs text-stone-400 line-through">{formatCurrency(listing.market_value)}</p>
            )}
          </div>
          <div className="text-right text-xs text-stone-500">
            {listing.sale_type === "auction" ? (
              <>
                {listing.highest_bid ? (
                  <p className="font-semibold text-stone-900">Top bid {formatCurrency(listing.highest_bid)}</p>
                ) : (
                  <p>No bids yet</p>
                )}
                {listing.auction_ends_at && <p>{timeLeft(listing.auction_ends_at)}</p>}
              </>
            ) : (
              <>
                <p>{vehicleStatusLabels[listing.vehicle_status]}</p>
                <p>
                  {listing.bid_count} offer{listing.bid_count === 1 ? "" : "s"}
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
