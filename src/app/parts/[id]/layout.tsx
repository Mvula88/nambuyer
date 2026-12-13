import type { Metadata } from "next";
import { createPublicClient } from "@/lib/supabase-public";
import { formatCurrency } from "@/lib/utils";
import { partsTitle } from "@/lib/parts";
import { PartsItem, PartsListing, PartsPhoto } from "@/types";

type Row = Pick<PartsListing, "kind" | "make" | "model" | "year_from" | "year_to" | "location"> & {
  parts_items: Pick<PartsItem, "label" | "available" | "price" | "position">[];
  parts_photos: Pick<PartsPhoto, "photo_url" | "position">[];
};

// Link previews for WhatsApp, Facebook and Google
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const { data } = await createPublicClient()
    .from("parts_listings")
    .select("kind, make, model, year_from, year_to, location, parts_items(label, available, price, position), parts_photos(photo_url, position)")
    .eq("id", id)
    .maybeSingle();

  const l = data as Row | null;
  if (!l) return { title: "Parts listing not available - NamBuyer" };

  const items = [...(l.parts_items || [])].sort((a, b) => a.position - b.position);
  const available = items.filter((i) => i.available);
  const name = partsTitle(l, items);
  const title = l.kind === "stripping" ? `${name} stripping for parts` : `${name}${items[0]?.price != null ? ` - ${formatCurrency(items[0].price)}` : ""}`;
  const description =
    l.kind === "stripping"
      ? `${available.length} parts available in ${l.location}: ${available.slice(0, 8).map((i) => i.label.toLowerCase()).join(", ")}${available.length > 8 ? " and more" : ""}. WhatsApp the seller on NamBuyer.`
      : `In ${l.location}. WhatsApp or call the seller on NamBuyer.`;
  const cover = [...(l.parts_photos || [])].sort((a, b) => a.position - b.position)[0]?.photo_url;

  return {
    title: `${title} | NamBuyer`,
    description,
    alternates: { canonical: `/parts/${id}` },
    openGraph: { title, description, url: `/parts/${id}`, siteName: "NamBuyer", type: "website", images: cover ? [{ url: cover }] : undefined },
    twitter: { card: cover ? "summary_large_image" : "summary", title, description, images: cover ? [cover] : undefined },
  };
}

export default function PartsListingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
