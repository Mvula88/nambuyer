// Posting to the NamBuyer Facebook Page through the Meta Graph API.
// Server only: reads the Page token from FB_PAGE_ACCESS_TOKEN, which must never reach the browser.

import { Listing, PartsListingFull } from "@/types";
import { damageTypeLabels, formatCurrency, listingTitle, natisLabels, siteUrl } from "@/lib/utils";
import { makeModel, partConditionLabels, partsTitle, yearRange } from "@/lib/parts";

const GRAPH = "https://graph.facebook.com/v27.0";

/** Facebook shows up to this many photos nicely in one post. */
const MAX_IMAGES = 10;

type GraphResult = { id?: string; post_id?: string; error?: { message?: string } };

/** A post image: either a public URL Facebook can fetch, or the file itself. */
export type PostImage = { url: string } | { bytes: ArrayBuffer; type: string };

function config() {
  const pageId = process.env.FB_PAGE_ID;
  const token = process.env.FB_PAGE_ACCESS_TOKEN;
  if (!pageId || !token) {
    throw new Error("Facebook isn't set up: add FB_PAGE_ID and FB_PAGE_ACCESS_TOKEN to the environment variables.");
  }
  return { pageId, token };
}

async function graphPost(path: string, body: URLSearchParams | FormData, token: string): Promise<GraphResult> {
  body.append("access_token", token);
  const res = await fetch(`${GRAPH}/${path}`, { method: "POST", body, cache: "no-store" });
  const data = (await res.json().catch(() => ({}))) as GraphResult;
  if (!res.ok || data.error) {
    throw new Error(`Facebook said: ${data.error?.message || `HTTP ${res.status}`}`);
  }
  return data;
}

/** Upload one image as an unpublished Page photo and return its id. */
async function uploadPhoto(pageId: string, token: string, image: PostImage): Promise<string> {
  const sendFile = async (bytes: ArrayBuffer, type: string) => {
    const form = new FormData();
    form.append("published", "false");
    form.append("source", new Blob([bytes], { type }), type === "image/png" ? "photo.png" : "photo.jpg");
    return graphPost(`${pageId}/photos`, form, token);
  };

  if ("bytes" in image) {
    const r = await sendFile(image.bytes, image.type);
    if (!r.id) throw new Error("Facebook didn't return a photo id.");
    return r.id;
  }

  try {
    const r = await graphPost(`${pageId}/photos`, new URLSearchParams({ url: image.url, published: "false" }), token);
    if (r.id) return r.id;
    throw new Error("Facebook didn't return a photo id.");
  } catch {
    // Facebook couldn't fetch the picture itself: download it here and send the file instead.
    const res = await fetch(image.url, { cache: "no-store" });
    if (!res.ok) throw new Error(`Couldn't download ${image.url} (HTTP ${res.status})`);
    const r = await sendFile(await res.arrayBuffer(), res.headers.get("content-type") || "image/jpeg");
    if (!r.id) throw new Error("Facebook didn't return a photo id.");
    return r.id;
  }
}

/** The post text for a car listing: plain lines and bullets, no emojis. */
export function listingPostMessage(l: Listing): string {
  const details = [
    l.location,
    `${l.mileage.toLocaleString("en-US")} km`,
    `${l.transmission === "automatic" ? "Automatic" : "Manual"} · ${l.fuel_type === "diesel" ? "Diesel" : "Petrol"}`,
  ];
  if (l.vehicle_status === "accident_damaged") {
    const kind = l.damage_type ? ` (${damageTypeLabels[l.damage_type].toLowerCase()})` : "";
    details.push(`Accident damaged${kind}, ${l.is_drivable ? "still drives" : "not drivable"}`);
  } else if (l.vehicle_status === "mechanical") {
    details.push(`Mechanical issues, ${l.is_drivable ? "still drives" : "not drivable"}`);
  }
  if (l.natis_status && l.natis_status !== "unknown") {
    details.push(`NaTIS: ${natisLabels[l.natis_status].label}`);
  }
  if (l.open_to_swap && l.sale_type === "offers") {
    details.push(`Swap considered${l.swap_wants ? `: ${l.swap_wants}` : ""}`);
  }

  return [
    listingTitle(l),
    l.sale_type === "auction"
      ? `Auction · bids from ${formatCurrency(l.asking_price)}`
      : `${formatCurrency(l.asking_price)} · offers welcome`,
    "",
    ...details.map((d) => `•  ${d}`),
    "",
    "See every photo and make an offer:",
    `${siteUrl}/cars/${l.id}`,
    "",
    "#NamBuyer #CarsForSale #Namibia",
  ].join("\n");
}

/** The post text for a parts listing: a single part, or a car being stripped with its parts list. */
export function partsPostMessage(l: PartsListingFull): string {
  const items = [...l.parts_items].sort((a, b) => a.position - b.position).filter((i) => i.available);
  const price = (p: number | null) => (p != null ? formatCurrency(p) : "ask for a quote");
  const years = yearRange(l);
  const lines: string[] = [];

  if (l.kind === "stripping") {
    lines.push(`Stripping for parts: ${partsTitle(l, items)}`);
    lines.push([l.engine, l.transmission === "automatic" ? "Automatic" : l.transmission === "manual" ? "Manual" : null, l.location].filter(Boolean).join(" · "));
    lines.push("", "Parts available:");
    const shown = items.slice(0, 12);
    lines.push(...shown.map((i) => `•  ${i.label}: ${price(i.price)}`));
    if (items.length > shown.length) lines.push(`•  and ${items.length - shown.length} more`);
  } else {
    lines.push(partsTitle(l, items));
    lines.push([price(items[0]?.price ?? null), l.part_condition ? partConditionLabels[l.part_condition] : null].filter(Boolean).join(" · "));
    lines.push("", `•  Fits ${makeModel(l)}${years ? ` ${years}` : ""}`, `•  ${l.location}`);
  }
  if (l.description) {
    const d = l.description.trim();
    lines.push("", d.length > 300 ? `${d.slice(0, 297).trimEnd()}...` : d);
  }
  lines.push("", "See the photos and contact the seller:", `${siteUrl}/parts/${l.id}`, "", "#NamBuyer #CarParts #Namibia");
  return lines.join("\n");
}

/**
 * Publish a post on the Page with the given images, in order.
 * Falls back to a link post if no image could be uploaded.
 * Returns the Facebook post id (e.g. "1284871121523074_1234567890") and any image problems.
 */
export async function publishPagePost({
  message,
  images,
  link,
}: {
  message: string;
  images: PostImage[];
  link: string;
}): Promise<{ postId: string; imageErrors: string[] }> {
  const { pageId, token } = config();

  const uploads = await Promise.allSettled(images.slice(0, MAX_IMAGES).map((img) => uploadPhoto(pageId, token, img)));
  const mediaIds = uploads.flatMap((u) => (u.status === "fulfilled" ? [u.value] : []));
  const imageErrors = uploads.flatMap((u) => (u.status === "rejected" ? [String(u.reason?.message || u.reason)] : []));
  if (imageErrors.length) console.error("Facebook image uploads failed:", imageErrors);

  const params = new URLSearchParams({ message });
  if (mediaIds.length) {
    mediaIds.forEach((id, i) => params.append(`attached_media[${i}]`, JSON.stringify({ media_fbid: id })));
  } else {
    params.append("link", link);
  }

  const result = await graphPost(`${pageId}/feed`, params, token);
  if (!result.id) throw new Error("Facebook didn't return a post id.");
  return { postId: result.id, imageErrors };
}

/** Public link to a Page post id like "pageid_postid". */
export function facebookPostUrl(postId: string): string {
  return `https://www.facebook.com/${postId}`;
}
