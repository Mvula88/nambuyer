// Posting to the NamBuyer Facebook Page through the Meta Graph API.
// Server only: reads the Page token from FB_PAGE_ACCESS_TOKEN, which must never reach the browser.

import { Listing } from "@/types";
import { damageTypeLabels, formatCurrency, listingTitle, natisLabels, siteUrl } from "@/lib/utils";

const GRAPH = "https://graph.facebook.com/v27.0";

/** Facebook shows up to this many photos nicely in one post. */
const MAX_PHOTOS = 10;

type GraphResult = { id?: string; post_id?: string; error?: { message?: string } };

function config() {
  const pageId = process.env.FB_PAGE_ID;
  const token = process.env.FB_PAGE_ACCESS_TOKEN;
  if (!pageId || !token) {
    throw new Error("Facebook isn't set up: add FB_PAGE_ID and FB_PAGE_ACCESS_TOKEN to the environment variables.");
  }
  return { pageId, token };
}

async function graphPost(path: string, params: Record<string, string>, token: string): Promise<GraphResult> {
  const res = await fetch(`${GRAPH}/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ ...params, access_token: token }),
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as GraphResult;
  if (!res.ok || data.error) {
    throw new Error(`Facebook said: ${data.error?.message || `HTTP ${res.status}`}`);
  }
  return data;
}

/** The post text for a car listing. */
export function listingPostMessage(l: Listing): string {
  const lines: string[] = [];
  lines.push(`🚗 ${listingTitle(l)}`);
  lines.push(
    l.sale_type === "auction"
      ? `💰 Auction · starting from ${formatCurrency(l.asking_price)}`
      : `💰 ${formatCurrency(l.asking_price)} · offers welcome`
  );
  lines.push(`📍 ${l.location}`);
  lines.push(
    `🛣️ ${l.mileage.toLocaleString("en-US")} km · ${l.transmission === "automatic" ? "Automatic" : "Manual"} · ${
      l.fuel_type === "diesel" ? "Diesel" : "Petrol"
    }`
  );

  if (l.vehicle_status === "accident_damaged") {
    const kind = l.damage_type ? ` (${damageTypeLabels[l.damage_type].toLowerCase()})` : "";
    lines.push(`⚠️ Accident damaged${kind} · ${l.is_drivable ? "still drives" : "not drivable"}`);
  } else if (l.vehicle_status === "mechanical") {
    lines.push(`🔧 Mechanical issues · ${l.is_drivable ? "still drives" : "not drivable"}`);
  }
  if (l.natis_status && l.natis_status !== "unknown") {
    lines.push(`📄 NaTIS: ${natisLabels[l.natis_status].label}`);
  }

  lines.push("");
  lines.push(`👉 See all photos and make an offer: ${siteUrl}/cars/${l.id}`);
  lines.push("");
  lines.push("#NamBuyer #CarsForSale #Namibia");
  return lines.join("\n");
}

/**
 * Publish a post on the Page with the given photos (first photo = first in the post).
 * Falls back to a link post if none of the photos could be uploaded.
 * Returns the Facebook post id, e.g. "1284871121523074_1234567890".
 */
export async function publishPagePost({
  message,
  photoUrls,
  link,
}: {
  message: string;
  photoUrls: string[];
  link: string;
}): Promise<string> {
  const { pageId, token } = config();

  // Upload photos unpublished first, then attach them all to one post.
  const uploads = await Promise.allSettled(
    photoUrls.slice(0, MAX_PHOTOS).map((url) => graphPost(`${pageId}/photos`, { url, published: "false" }, token))
  );
  const mediaIds = uploads.flatMap((u) => (u.status === "fulfilled" && u.value.id ? [u.value.id] : []));

  const params: Record<string, string> = { message };
  if (mediaIds.length) {
    mediaIds.forEach((id, i) => (params[`attached_media[${i}]`] = JSON.stringify({ media_fbid: id })));
  } else {
    params.link = link;
  }

  const result = await graphPost(`${pageId}/feed`, params, token);
  if (!result.id) throw new Error("Facebook didn't return a post id.");
  return result.id;
}

/** Public link to a Page post id like "pageid_postid". */
export function facebookPostUrl(postId: string): string {
  return `https://www.facebook.com/${postId}`;
}
