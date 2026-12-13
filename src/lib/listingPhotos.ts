import type { SupabaseClient } from "@supabase/supabase-js";
import { compressImage } from "./imageCompress";

/**
 * Copy a picked photo into memory straight away. On some Android phones the browser
 * loses access to a picked gallery photo before the upload starts, and the upload then
 * fails without reaching the server. A copy in memory can always be uploaded.
 * Returns null if the photo can't be read at all.
 */
export async function readIntoMemory(file: File): Promise<File | null> {
  try {
    const bytes = await file.arrayBuffer();
    if (bytes.byteLength === 0) return null;
    return new File([bytes], file.name, { type: file.type, lastModified: file.lastModified });
  } catch {
    return null;
  }
}

/**
 * Upload photos to a listing, starting at `firstPosition`. Each photo is tried twice.
 * Returns how many photos could not be uploaded.
 */
export async function uploadListingPhotos(
  supabase: SupabaseClient,
  userId: string,
  listingId: string,
  photos: File[],
  firstPosition = 0,
  /** listing_photos for cars, parts_photos for the Parts section */
  table: "listing_photos" | "parts_photos" = "listing_photos"
): Promise<number> {
  let failed = 0;
  for (let i = 0; i < photos.length; i++) {
    const position = firstPosition + i;
    try {
      // Shrink big phone photos so pages load fast on mobile data
      const file = await compressImage(photos[i]);
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "jpg";
      const newPath = () => `${userId}/${listingId}/${position}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`;

      let filePath = newPath();
      let { error } = await supabase.storage.from("car-photos").upload(filePath, file, { contentType: file.type });
      if (error) {
        console.error("Photo upload error, retrying:", error);
        filePath = newPath();
        ({ error } = await supabase.storage.from("car-photos").upload(filePath, file, { contentType: file.type }));
      }
      if (error) throw error;

      const {
        data: { publicUrl },
      } = supabase.storage.from("car-photos").getPublicUrl(filePath);

      const { error: insertError } = await supabase
        .from(table)
        .insert({ listing_id: listingId, photo_url: publicUrl, photo_path: filePath, position });
      if (insertError) {
        await supabase.storage.from("car-photos").remove([filePath]);
        throw insertError;
      }
    } catch (err) {
      console.error("Photo upload failed:", err);
      failed++;
    }
  }
  return failed;
}
