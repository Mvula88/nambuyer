import { PartsItem, PartsListing } from "@/types";

/** The parts list used by stripping-car checklists, single parts and the search. */
export const partGroups: { name: string; parts: { key: string; label: string; optional?: boolean }[] }[] = [
  {
    name: "Engine & gearbox",
    parts: [
      { key: "engine", label: "Engine" },
      { key: "gearbox", label: "Gearbox" },
      { key: "diff", label: "Diff", optional: true },
      { key: "ecu", label: "ECU / computer box" },
      { key: "turbo", label: "Turbo", optional: true },
      { key: "radiator", label: "Radiator" },
      { key: "alternator", label: "Alternator" },
      { key: "starter", label: "Starter" },
      { key: "aircon", label: "Aircon compressor" },
      { key: "fuel_pump", label: "Fuel pump" },
      { key: "exhaust", label: "Exhaust" },
    ],
  },
  {
    name: "Body",
    parts: [
      { key: "front_bumper", label: "Front bumper" },
      { key: "rear_bumper", label: "Rear bumper" },
      { key: "grille", label: "Grille" },
      { key: "bonnet", label: "Bonnet" },
      { key: "boot_lid", label: "Boot / tailgate" },
      { key: "front_doors", label: "Front doors" },
      { key: "rear_doors", label: "Rear doors" },
      { key: "fenders", label: "Fenders / wings" },
      { key: "side_mirrors", label: "Side mirrors" },
      { key: "windscreen", label: "Windscreen" },
      { key: "side_windows", label: "Side windows" },
      { key: "load_bin", label: "Load bin (bakkie)", optional: true },
      { key: "canopy", label: "Canopy", optional: true },
    ],
  },
  {
    name: "Lights",
    parts: [
      { key: "headlights", label: "Headlights" },
      { key: "taillights", label: "Taillights" },
      { key: "fog_lights", label: "Fog lights", optional: true },
    ],
  },
  {
    name: "Wheels & suspension",
    parts: [
      { key: "rims", label: "Rims" },
      { key: "tyres", label: "Tyres" },
      { key: "shocks", label: "Shocks & springs" },
      { key: "suspension", label: "Control arms & suspension" },
      { key: "brakes", label: "Brakes & calipers" },
      { key: "steering_rack", label: "Steering rack" },
    ],
  },
  {
    name: "Interior",
    parts: [
      { key: "seats", label: "Seats" },
      { key: "dashboard", label: "Dashboard" },
      { key: "steering_wheel", label: "Steering wheel" },
      { key: "radio", label: "Radio / screen" },
      { key: "instrument_cluster", label: "Instrument cluster" },
      { key: "airbags", label: "Airbags" },
      { key: "door_panels", label: "Door panels" },
    ],
  },
];

export const allParts = partGroups.flatMap((g) => g.parts);

export function partLabel(key: string): string {
  return allParts.find((p) => p.key === key)?.label ?? key;
}

export const partConditionLabels: Record<NonNullable<PartsListing["part_condition"]>, string> = {
  new: "New",
  used_good: "Used, good",
  used_fair: "Used, some wear",
  damaged: "Damaged (for repair)",
};

/** Statuses as the seller and admin see them. */
export const partsStatusLabels: Record<PartsListing["status"], string> = {
  pending: "Awaiting approval",
  active: "Live",
  rejected: "Not approved",
  expired: "Hidden (not confirmed)",
  closed: "Closed",
  removed: "Taken down",
};

export const partsStatusColors: Record<PartsListing["status"], string> = {
  pending: "bg-amber-50 text-amber-700 border border-amber-200",
  active: "bg-brand-50 text-brand-700 border border-brand-200",
  rejected: "bg-red-50 text-red-700 border border-red-200",
  expired: "bg-amber-50 text-amber-700 border border-amber-200",
  closed: "bg-stone-100 text-stone-700 border border-stone-200",
  removed: "bg-red-50 text-red-700 border border-red-200",
};

export function yearRange(l: Pick<PartsListing, "year_from" | "year_to">): string {
  if (l.year_from && l.year_to) return l.year_from === l.year_to ? `${l.year_from}` : `${l.year_from}–${l.year_to}`;
  if (l.year_from) return `${l.year_from} and later`;
  if (l.year_to) return `up to ${l.year_to}`;
  return "";
}

/** "Toyota Hilux", or just the model text when the make is "Other" (e.g. "any car", "Chery Tiggo"). */
export function makeModel(l: Pick<PartsListing, "make" | "model">): string {
  return l.make === "Other" ? l.model : `${l.make} ${l.model}`;
}

/** "2014 Volkswagen Polo Vivo" for a stripping car, "Rims for Toyota Hilux 2016–2022" for a part. */
export function partsTitle(l: Pick<PartsListing, "kind" | "make" | "model" | "year_from" | "year_to">, items?: Pick<PartsItem, "label">[]): string {
  if (l.kind === "stripping") return `${l.year_from ?? ""} ${makeModel(l)}`.trim();
  const years = yearRange(l);
  return `${items?.[0]?.label ?? "Part"} for ${makeModel(l)}${years ? ` ${years}` : ""}`;
}

/** Turn a Namibian phone number into international digits, e.g. "081 234 5678" -> "264812345678". */
export function intlPhone(phone: string): string {
  let d = phone.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("264")) return d;
  if (d.startsWith("0")) return `264${d.slice(1)}`;
  if (d.length === 9 && d.startsWith("8")) return `264${d}`;
  return d;
}

export function whatsappLink(phone: string, text: string): string {
  return `https://wa.me/${intlPhone(phone)}?text=${encodeURIComponent(text)}`;
}

// Towns grouped by area, so results nearest the buyer come first
const regions: Record<string, string[]> = {
  north: ["Oshakati", "Ondangwa", "Ongwediva", "Rundu", "Katima Mulilo"],
  northCentral: ["Tsumeb", "Grootfontein", "Otjiwarongo", "Outjo"],
  central: ["Windhoek", "Okahandja", "Rehoboth", "Gobabis"],
  coast: ["Walvis Bay", "Swakopmund", "Henties Bay"],
  south: ["Keetmanshoop", "Mariental", "Lüderitz"],
};

/** 0 = same town, 1 = same area, 2 = elsewhere. */
export function townDistance(from: string, to: string): number {
  if (!from) return 0;
  if (from === to) return 0;
  const area = Object.values(regions).find((towns) => towns.includes(from));
  return area && area.includes(to) ? 1 : 2;
}

function words(s: string): string[] {
  return s
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

/** Lenient model match: "Polo" finds "Polo Vivo", "Hilux D4D" finds "Hilux". */
export function modelMatches(listingModel: string, query: string): boolean {
  const q = words(query);
  if (q.length === 0) return true;
  const m = words(listingModel);
  if (m.length === 0) return false;
  return m.join(" ").includes(q[0]) || q.join(" ").includes(m[0]);
}

/** Does a listing fit a car of this year? Stripping cars allow 2 years either side (same model generation). */
export function yearMatches(l: Pick<PartsListing, "kind" | "year_from" | "year_to">, year: number | null): boolean {
  if (!year) return true;
  const slack = l.kind === "stripping" ? 2 : 0;
  const from = (l.year_from ?? 0) - slack;
  const to = (l.year_to ?? 9999) + slack;
  return year >= from && year <= to;
}

/** The Parts page is linked from the menu, footer and sitemap once this many listings are live. */
export const PARTS_PUBLIC_MIN = 15;

export const PARTS_SAFETY_NOTE = "Pay when you collect the part. Never pay a deposit up front.";
