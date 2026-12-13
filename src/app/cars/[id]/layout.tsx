import type { Metadata } from "next";
import { createPublicClient } from "@/lib/supabase-public";
import { discountPercent, formatCurrency, isWriteoff, listingTitle, natisLabels, vehicleStatusLabels, writeoffLabels } from "@/lib/utils";
import { Listing, ListingPhoto } from "@/types";

type Row = Pick<
  Listing,
  "year" | "make" | "model" | "asking_price" | "market_value" | "location" | "mileage" | "vehicle_status" | "status" | "writeoff_status" | "natis_status"
> & { listing_photos: Pick<ListingPhoto, "photo_url" | "position">[] };

// Link previews for WhatsApp, Facebook and Google: title, price and the cover photo
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const { data } = await createPublicClient()
    .from("listings")
    .select("year, make, model, asking_price, market_value, location, mileage, vehicle_status, status, writeoff_status, natis_status, listing_photos(photo_url, position)")
    .eq("id", id)
    .maybeSingle();

  const l = data as Row | null;
  if (!l) return { title: "Car not available - NamBuyer" };

  const discount = discountPercent(l);
  const title = `${listingTitle(l)} - ${formatCurrency(l.asking_price)}${l.status === "sold" ? " (sold)" : ""}`;
  const description = [
    discount ? `${discount}% below market.` : null,
    `${vehicleStatusLabels[l.vehicle_status]}, ${l.mileage.toLocaleString()} km, in ${l.location}.`,
    isWriteoff(l) && l.writeoff_status ? `${writeoffLabels[l.writeoff_status].label}.` : null,
    l.natis_status === "deregistered" || l.natis_status === "rebuilt" ? `NaTIS: ${natisLabels[l.natis_status].label}.` : null,
    "Make an offer on NamBuyer.",
  ]
    .filter(Boolean)
    .join(" ");
  const cover = [...(l.listing_photos || [])].sort((a, b) => a.position - b.position)[0]?.photo_url;

  return {
    title: `${title} | NamBuyer`,
    description,
    alternates: { canonical: `/cars/${id}` },
    openGraph: {
      title,
      description,
      url: `/cars/${id}`,
      siteName: "NamBuyer",
      type: "website",
      images: cover ? [{ url: cover }] : undefined,
    },
    twitter: { card: cover ? "summary_large_image" : "summary", title, description, images: cover ? [cover] : undefined },
  };
}

export default function CarLayout({ children }: { children: React.ReactNode }) {
  return children;
}
