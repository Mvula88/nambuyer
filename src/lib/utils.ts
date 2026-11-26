import { BidStatus, DamageType, Listing, ListingStatus } from "@/types";

export const namibianTowns = [
  "Windhoek",
  "Walvis Bay",
  "Swakopmund",
  "Oshakati",
  "Rundu",
  "Katima Mulilo",
  "Otjiwarongo",
  "Gobabis",
  "Keetmanshoop",
  "Mariental",
  "Tsumeb",
  "Ondangwa",
  "Okahandja",
  "Grootfontein",
  "Rehoboth",
  "Outjo",
  "Lüderitz",
  "Henties Bay",
  "Ongwediva",
  "Other",
];

export const carMakes = [
  "Toyota",
  "Volkswagen",
  "Nissan",
  "Ford",
  "Hyundai",
  "Kia",
  "Mercedes-Benz",
  "BMW",
  "Audi",
  "Honda",
  "Mazda",
  "Mitsubishi",
  "Isuzu",
  "Chevrolet",
  "Suzuki",
  "Renault",
  "Jeep",
  "Land Rover",
  "Subaru",
  "Opel",
  "Other",
];

export function formatCurrency(amount: number): string {
  // Browsers show NAD as a bare "$", so add the Namibian "N$" prefix ourselves
  return `N$${new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(amount)}`;
}

export function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("en-NA", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDateTime(dateString: string): string {
  return new Date(dateString).toLocaleDateString("en-NA", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function listingTitle(l: Pick<Listing, "year" | "make" | "model">): string {
  return `${l.year} ${l.make} ${l.model}`;
}

/** Percentage below the seller's stated market value, or null if unknown. */
export function discountPercent(l: Pick<Listing, "asking_price" | "market_value">): number | null {
  if (!l.market_value || l.market_value <= l.asking_price) return null;
  return Math.round(((l.market_value - l.asking_price) / l.market_value) * 100);
}

export function auctionEnded(l: Pick<Listing, "sale_type" | "auction_ends_at">): boolean {
  return l.sale_type === "auction" && !!l.auction_ends_at && new Date(l.auction_ends_at) < new Date();
}

export function timeLeft(endsAt: string): string {
  const ms = new Date(endsAt).getTime() - Date.now();
  if (ms <= 0) return "Ended";
  const mins = Math.floor(ms / 60000);
  const days = Math.floor(mins / 1440);
  const hours = Math.floor((mins % 1440) / 60);
  if (days > 0) return `${days}d ${hours}h left`;
  if (hours > 0) return `${hours}h ${mins % 60}m left`;
  return `${mins}m left`;
}

export const damageTypeLabels: Record<DamageType, string> = {
  front: "Front collision",
  rear: "Rear collision",
  side: "Side impact",
  rollover: "Rollover",
  flood: "Flood damage",
  fire: "Fire damage",
  hail: "Hail damage",
  multiple: "Multiple / extensive",
};

export const vehicleStatusLabels: Record<Listing["vehicle_status"], string> = {
  used: "Used",
  rebuilt: "Rebuilt",
  accident_damaged: "Accident damaged",
};

export const statusLabels: Record<ListingStatus, string> = {
  pending: "Awaiting approval",
  active: "Live",
  rejected: "Rejected",
  sold: "Sold",
  withdrawn: "Withdrawn",
};

export const statusColors: Record<ListingStatus, string> = {
  pending: "bg-amber-50 text-amber-700 border border-amber-200",
  active: "bg-brand-50 text-brand-700 border border-brand-200",
  rejected: "bg-red-50 text-red-700 border border-red-200",
  sold: "bg-stone-100 text-stone-700 border border-stone-200",
  withdrawn: "bg-stone-50 text-stone-500 border border-stone-200",
};

export const bidStatusLabels: Record<BidStatus, string> = {
  pending: "Open",
  accepted: "Accepted",
  declined: "Declined",
  withdrawn: "Withdrawn",
};

export const bidStatusColors: Record<BidStatus, string> = {
  pending: "bg-stone-100 text-stone-700 border border-stone-200",
  accepted: "bg-brand-50 text-brand-700 border border-brand-200",
  declined: "bg-stone-50 text-stone-500 border border-stone-200",
  withdrawn: "bg-stone-50 text-stone-500 border border-stone-200",
};

/** Turn a Supabase/Postgres error into a message a user can read. */
export function errorMessage(err: unknown, fallback = "Something went wrong. Please try again."): string {
  const e = err as { message?: string };
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return "Unable to connect. Please check your internet connection.";
  }
  return e?.message || fallback;
}

/** Only allow redirects to pages on this site (blocks "//evil.com"). */
export function safeNext(next: string | null, fallback = "/account"): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}
