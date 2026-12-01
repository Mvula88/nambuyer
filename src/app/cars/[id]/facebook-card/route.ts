import { createPublicClient } from "@/lib/supabase-public";
import { CARD_SIZE, renderListingCard } from "@/lib/facebookCard";
import { ListingWithPhotos } from "@/types";
import { siteUrl } from "@/lib/utils";

/** Preview of the branded Facebook card for a live listing: /cars/{id}/facebook-card */
export async function GET(_req: Request, ctx: RouteContext<"/cars/[id]/facebook-card">) {
  const { id } = await ctx.params;
  const { data } = await createPublicClient()
    .from("listings")
    .select("*, listing_photos(*)")
    .eq("id", id)
    .eq("status", "active")
    .maybeSingle();
  const listing = data as ListingWithPhotos | null;
  if (!listing || listing.vehicle_status === "end_of_life") return new Response("Not found", { status: 404 });

  const first = [...listing.listing_photos].sort((a, b) => a.position - b.position)[0]?.photo_url;
  const cover = first ? new URL(first, siteUrl).toString() : undefined;
  const png = await renderListingCard(listing, cover);
  return new Response(png, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=300",
      "X-Image-Size": `${CARD_SIZE.width}x${CARD_SIZE.height}`,
    },
  });
}
