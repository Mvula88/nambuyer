import { createPublicClient } from "@/lib/supabase-public";
import { CARD_SIZE, renderPartsCard } from "@/lib/facebookCard";
import { PartsListingFull } from "@/types";
import { siteUrl } from "@/lib/utils";

/** Preview of the branded Facebook card for a live parts listing: /parts/{id}/facebook-card */
export async function GET(_req: Request, ctx: RouteContext<"/parts/[id]/facebook-card">) {
  const { id } = await ctx.params;
  const { data } = await createPublicClient()
    .from("parts_listings")
    .select("*, parts_items(*), parts_photos(*)")
    .eq("id", id)
    .eq("status", "active")
    .maybeSingle();
  const listing = data as PartsListingFull | null;
  if (!listing) return new Response("Not found", { status: 404 });

  const first = [...listing.parts_photos].sort((a, b) => a.position - b.position)[0]?.photo_url;
  const cover = first ? new URL(first, siteUrl).toString() : undefined;
  const png = await renderPartsCard(listing, cover);
  return new Response(png, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=300",
      "X-Image-Size": `${CARD_SIZE.width}x${CARD_SIZE.height}`,
    },
  });
}
