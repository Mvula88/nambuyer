import type { MetadataRoute } from "next";
import { createPublicClient } from "@/lib/supabase-public";
import { makeSlugs, siteUrl, SOLD_PAGE_MIN, townSlugs } from "@/lib/utils";
import { PARTS_PUBLIC_MIN } from "@/lib/parts";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { data } = await createPublicClient()
    .from("listings")
    .select("id, updated_at")
    .eq("status", "active")
    .order("ranked_at", { ascending: false })
    .limit(5000);

  // The Sold page only exists once enough cars have sold through NamBuyer
  const { count: soldCount } = await createPublicClient()
    .from("listings")
    .select("id", { count: "exact", head: true })
    .eq("status", "sold")
    .eq("sold_via", "nambuyer")
    .neq("vehicle_status", "end_of_life");

  // The Parts page is listed once it has enough live listings
  const { data: parts } = await createPublicClient()
    .from("parts_listings")
    .select("id, updated_at")
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(5000);
  const partsLive = (parts?.length || 0) >= PARTS_PUBLIC_MIN;

  const paths = ["", "/cars", "/sell", "/how-it-works", "/about", "/safety", "/terms", "/privacy"];
  if ((soldCount || 0) >= SOLD_PAGE_MIN) paths.push("/sold");
  if (partsLive) paths.push("/parts");

  const pages = paths.map((p) => ({
    url: `${siteUrl}${p}`,
    changeFrequency: "daily" as const,
    priority: p === "" ? 1 : 0.7,
  }));

  return [
    ...pages,
    ...makeSlugs.map((m) => ({ url: `${siteUrl}/make/${m.slug}`, changeFrequency: "daily" as const, priority: 0.6 })),
    ...townSlugs.map((t) => ({ url: `${siteUrl}/town/${t.slug}`, changeFrequency: "daily" as const, priority: 0.6 })),
    ...(data || []).map((l) => ({ url: `${siteUrl}/cars/${l.id}`, lastModified: l.updated_at, priority: 0.8 })),
    ...(partsLive ? parts || [] : []).map((l) => ({ url: `${siteUrl}/parts/${l.id}`, lastModified: l.updated_at, priority: 0.6 })),
  ];
}
