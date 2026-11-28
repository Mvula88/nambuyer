import type { MetadataRoute } from "next";
import { createPublicClient } from "@/lib/supabase-public";
import { makeSlugs, siteUrl, townSlugs } from "@/lib/utils";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { data } = await createPublicClient()
    .from("listings")
    .select("id, updated_at")
    .eq("status", "active")
    .order("ranked_at", { ascending: false })
    .limit(5000);

  const pages = ["", "/cars", "/sell", "/how-it-works", "/about", "/safety", "/terms", "/privacy"].map((p) => ({
    url: `${siteUrl}${p}`,
    changeFrequency: "daily" as const,
    priority: p === "" ? 1 : 0.7,
  }));

  return [
    ...pages,
    ...makeSlugs.map((m) => ({ url: `${siteUrl}/make/${m.slug}`, changeFrequency: "daily" as const, priority: 0.6 })),
    ...townSlugs.map((t) => ({ url: `${siteUrl}/town/${t.slug}`, changeFrequency: "daily" as const, priority: 0.6 })),
    ...(data || []).map((l) => ({ url: `${siteUrl}/cars/${l.id}`, lastModified: l.updated_at, priority: 0.8 })),
  ];
}
