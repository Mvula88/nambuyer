import { BidStatus, BodyType, DamageType, EditableListingField, Listing, ListingStatus, NatisStatus, RemovalReason, ReportReason, SwapTopup, WriteoffStatus } from "@/types";
import { friendlyAuthError } from "@/lib/authErrors";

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
  // vehicle_status is the car's physical condition. "used" is stored for "runs fine".
  used: "Runs fine",
  rebuilt: "Rebuilt", // old value, now a NaTIS status
  accident_damaged: "Accident damaged",
  mechanical: "Mechanical issues",
  end_of_life: "End of life / scrap",
};

/** Condition filters used on the browse page, home search and saved searches. `value` is the URL ?type= value. */
export const conditionFilters: { value: string; status: Listing["vehicle_status"]; label: string }[] = [
  { value: "running", status: "used", label: "Runs fine" },
  { value: "mechanical", status: "mechanical", label: "Mechanical issues / breakdown" },
  { value: "damaged", status: "accident_damaged", label: "Accident-damaged" },
];

/** Body types, in the order the forms and the category row show them */
export const bodyTypeLabels: Record<BodyType, string> = {
  car: "Car (sedan or hatchback)",
  bakkie: "Bakkie",
  suv: "SUV",
  minibus: "Minibus or van",
  truck: "Truck",
  other: "Other",
};

/** Registration status on the NaTIS system (separate from the car's condition). */
export const natisLabels: Record<NatisStatus, { label: string; hint: string }> = {
  new: { label: "New", hint: "Still registered to the first owner, who bought it new" },
  used: { label: "Used", hint: "Normal used registration (most used cars, local or imported)" },
  // Stored as "rebuilt", but NaTIS papers show a written-off car as "Built-up"
  rebuilt: { label: "Built-up", hint: "Written off, repaired and registered again (papers say Built-up)" },
  deregistered: {
    label: "Deregistered",
    hint: "Removed from the NaTIS system, e.g. scrapped off or deregistered by a previous owner",
  },
  unknown: { label: "Not sure", hint: "Seller doesn't know the NaTIS status" },
};

/** Whether the insurer wrote the car off. Asked for accident-damaged cars. */
export const writeoffLabels: Record<WriteoffStatus, { label: string; hint: string }> = {
  not_written_off: { label: "Not written off", hint: "Still has its normal registration papers" },
  repairable: { label: "Write-off, repairable", hint: "Insurance write-off that can be rebuilt and re-registered" },
  parts_only: { label: "Write-off, parts only", hint: "Insurance write-off for parts or scrap only" },
  unknown: { label: "Not sure", hint: "Seller doesn't know the write-off status" },
};

export function needsWriteoffStatus(status: Listing["vehicle_status"] | ""): boolean {
  return status === "accident_damaged";
}

export function isWriteoff(l: Pick<Listing, "writeoff_status">): boolean {
  return l.writeoff_status === "repairable" || l.writeoff_status === "parts_only";
}

/** Statuses where the seller must say if the car drives and describe the problem. */
export function hasProblemReport(status: Listing["vehicle_status"] | ""): boolean {
  return status === "accident_damaged" || status === "mechanical" || status === "end_of_life";
}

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

/**
 * Turn an error into a message a user can read, without exposing the backend's own wording.
 * Shown as-is: our own `throw new Error("...")` and `raise exception '...'` messages from our
 * database functions (code P0001). Everything else (constraint, permission, storage, auth
 * errors) gets our wording; the raw error goes to the console for debugging.
 */
export function errorMessage(err: unknown, fallback = "Something went wrong. Please try again."): string {
  const offline = "Unable to connect. Please check your internet connection.";
  if (typeof navigator !== "undefined" && !navigator.onLine) return offline;
  if (!err) return fallback;

  const e = err as { message?: string; code?: unknown; name?: string; statusCode?: unknown; status?: unknown };
  const message = typeof e.message === "string" ? e.message : "";
  const name = e.name ?? "";

  if (/^Auth/.test(name)) return friendlyAuthError(err);
  if (/failed to fetch|network ?error|load failed/i.test(message)) return offline;
  if (e.code === "P0001" && message) return message;

  const fromBackend = e.code !== undefined || e.statusCode !== undefined || /Storage|Postgrest|Functions/.test(name);
  if (fromBackend || !message) {
    console.error(err);
    return fallback;
  }
  return message;
}

/** Only allow redirects to pages on this site (blocks "//evil.com"). */
export function safeNext(next: string | null, fallback = "/account"): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

// ---------- Boosts & badges ----------

export function isFeatured(l: Pick<Listing, "featured_until">): boolean {
  return !!l.featured_until && new Date(l.featured_until) > new Date();
}

export function isUrgent(l: Pick<Listing, "urgent_until">): boolean {
  return !!l.urgent_until && new Date(l.urgent_until) > new Date();
}

/** Featured cars first, then by ranking time (newest / bumped first). Keeps the incoming order otherwise. */
export function featuredFirst<T extends Pick<Listing, "featured_until">>(list: T[]): T[] {
  return [...list.filter(isFeatured), ...list.filter((l) => !isFeatured(l))];
}

export const reportReasonLabels: Record<ReportReason, string> = {
  scam: "Looks like a scam",
  not_owner: "Seller may not own this car",
  wrong_info: "Wrong or misleading details",
  already_sold: "Car is already sold",
  duplicate: "Duplicate listing",
  offensive: "Offensive content",
  other: "Something else",
};

// ---------- SEO pages (make & town) ----------

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export const makeSlugs = carMakes.filter((m) => m !== "Other").map((m) => ({ name: m, slug: slugify(m) }));
export const townSlugs = namibianTowns.filter((t) => t !== "Other").map((t) => ({ name: t, slug: slugify(t) }));

// Public address for link previews and the sitemap. Falls back to the production domain Vercel provides.
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")
).replace(/\/$/, "");

// ---------- Private document uploads ----------

export const MAX_DOC_BYTES = 10 * 1024 * 1024;
export const DOC_ACCEPT = "image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf";

export function docProblem(file: File): string | null {
  if (file.size > MAX_DOC_BYTES) return "That file is bigger than 10 MB. Please take a smaller photo.";
  // Some phones give HEIC photos no file type, so allow them by name too
  if (!DOC_ACCEPT.split(",").includes(file.type) && !/\.(heic|heif)$/i.test(file.name))
    return "Please upload a photo (JPG, PNG) or a PDF.";
  return null;
}

/** The public "Sold on NamBuyer" page only appears once this many cars have sold through NamBuyer. */
export const SOLD_PAGE_MIN = 8;

/** Minimum password length. Keep in line with Supabase → Authentication → Password settings. */
export const MIN_PASSWORD = 8;

// ---------- Seller edit & removal requests ----------

export const removalReasonLabels: Record<RemovalReason, string> = {
  sold_nambuyer: "I sold it to a buyer I met on NamBuyer",
  sold_elsewhere: "I sold the car somewhere else",
  not_selling: "I no longer want to sell it",
  car_unavailable: "The car is no longer available (e.g. stolen, scrapped)",
  other: "Other reason",
};

export const editableFieldLabels: Record<EditableListingField, string> = {
  make: "Make",
  model: "Model",
  year: "Year",
  mileage: "Mileage",
  color: "Color",
  transmission: "Transmission",
  fuel_type: "Fuel",
  condition: "Overall condition",
  vehicle_status: "Condition of the car",
  natis_status: "NaTIS status",
  writeoff_status: "Insurance write-off",
  damage_type: "Damage type",
  is_drivable: "Drivable",
  damage_description: "Damage / problem description",
  known_issues: "Known issues",
  description: "Description",
  asking_price: "Price",
  market_value: "Market value",
  location: "Location",
  open_to_swap: "Open to swaps",
  swap_wants: "Would swap for",
  swap_topup: "Swap top-up",
  body_type: "Body type",
};

/** Swap top-up, worded for buyers (the seller chose it from their side). */
export const swapTopupLabels: Record<SwapTopup, { seller: string; buyer: string }> = {
  seller_adds: { seller: "I'll add cash", buyer: "Seller can add cash" },
  buyer_adds: { seller: "I want cash on top", buyer: "Seller wants cash on top" },
  either: { seller: "Either way", buyer: "Top-up either way" },
};

/** Human-readable value of an editable field, for before/after views. */
export function formatListingField(field: EditableListingField, value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  switch (field) {
    case "asking_price":
    case "market_value":
      return formatCurrency(Number(value));
    case "mileage":
      return `${Number(value).toLocaleString()} km`;
    case "is_drivable":
    case "open_to_swap":
      return value ? "Yes" : "No";
    case "swap_topup":
      return swapTopupLabels[value as SwapTopup]?.buyer ?? String(value);
    case "vehicle_status":
      return vehicleStatusLabels[value as Listing["vehicle_status"]] ?? String(value);
    case "natis_status":
      return natisLabels[value as NatisStatus]?.label ?? String(value);
    case "writeoff_status":
      return writeoffLabels[value as WriteoffStatus]?.label ?? String(value);
    case "damage_type":
      return damageTypeLabels[value as DamageType] ?? String(value);
    case "body_type":
      return bodyTypeLabels[value as BodyType] ?? String(value);
    case "transmission":
    case "fuel_type":
    case "condition":
      return String(value).charAt(0).toUpperCase() + String(value).slice(1);
    default:
      return String(value);
  }
}
