"use server";

import { createClient } from "@/lib/supabase-server";
import { facebookPostUrl, listingPostMessage, PostImage, publishPagePost } from "@/lib/facebook";
import { renderListingCard } from "@/lib/facebookCard";
import { siteUrl } from "@/lib/utils";
import { ListingWithPhotos } from "@/types";

export type FacebookPostResult =
  | { ok: true; url: string; warning?: string }
  | { ok: true; skipped: "already_posted" }
  | { ok: false; error: string };

/**
 * Post a live listing to the NamBuyer Facebook Page. Admins only.
 * `automatic` is used by "Approve & publish": it skips cars that were already posted once.
 */
export async function postListingToFacebook(listingId: string, automatic = false): Promise<FacebookPostResult> {
  try {
    const supabase = await createClient();

    // Server Actions can be called directly, so check the caller here, not just in the admin layout.
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, error: "Please log in again." };
    const { data: profile } = await supabase.from("profiles").select("is_admin").eq("id", user.id).single();
    if (!profile?.is_admin) return { ok: false, error: "Only admins can post to Facebook." };

    const { data } = await supabase.from("listings").select("*, listing_photos(*)").eq("id", listingId).single();
    const listing = data as ListingWithPhotos | null;
    if (!listing) return { ok: false, error: "Listing not found." };
    if (listing.status !== "active") return { ok: false, error: "Only live (approved) listings can be posted." };
    if (listing.vehicle_status === "end_of_life") return { ok: false, error: "Scrap leads are private and are never posted." };

    if (automatic) {
      const { count } = await supabase
        .from("facebook_posts")
        .select("id", { count: "exact", head: true })
        .eq("listing_id", listingId);
      if (count) return { ok: true, skipped: "already_posted" };
    }

    // Seeded listings store site-relative paths (/listings/...); Facebook and the card renderer need full URLs.
    const photoUrls = [...listing.listing_photos]
      .sort((a, b) => a.position - b.position)
      .map((p) => new URL(p.photo_url, siteUrl).toString());

    // First image: the branded NamBuyer card. Then the car's own photos.
    const images: PostImage[] = [];
    try {
      images.push({ bytes: await renderListingCard(listing, photoUrls[0]), type: "image/png" });
    } catch (err) {
      console.error("Could not draw the Facebook card:", err);
    }
    images.push(...photoUrls.map((url) => ({ url })));

    const { postId, imageErrors } = await publishPagePost({
      message: listingPostMessage(listing),
      images,
      link: `${siteUrl}/cars/${listing.id}`,
    });

    const { error } = await supabase
      .from("facebook_posts")
      .insert({ listing_id: listingId, post_id: postId, automatic, posted_by: user.id });
    if (error) console.error("Posted to Facebook but could not save the record:", error.message);

    return {
      ok: true,
      url: facebookPostUrl(postId),
      warning: imageErrors.length ? `${imageErrors.length} picture(s) couldn't be added. ${imageErrors[0]}` : undefined,
    };
  } catch (err) {
    // Not errorMessage(): it checks navigator.onLine, which Node doesn't provide.
    return { ok: false, error: err instanceof Error ? err.message : "Something went wrong. Please try again." };
  }
}
