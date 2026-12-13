import type { SupabaseClient } from "@supabase/supabase-js";
import { PrivateDocument } from "@/types";
import { compressImage } from "./imageCompress";

const BUCKET = "private-docs";

/**
 * Upload a registration paper or ID to the private bucket and record it.
 * Files live under <user id>/... so only the owner and admins can open them.
 */
export async function uploadPrivateDoc(
  supabase: SupabaseClient,
  userId: string,
  file: File,
  docType: PrivateDocument["doc_type"],
  listingId: string | null = null,
  /** For the car check photo of a car being stripped for parts (instead of listingId) */
  partsListingId: string | null = null
) {
  // Keep documents sharper than car photos so the text (and VIN) stays readable. PDFs are left as they are.
  file = await compressImage(file, 2400, 0.85);
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const folder = listingId || partsListingId ? `${userId}/${listingId || partsListingId}` : `${userId}/id`;
  const path = `${folder}/${docType}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type });
  if (uploadError) throw uploadError;

  const { error: insertError } = await supabase
    .from("private_documents")
    .insert({ owner_id: userId, listing_id: listingId, ...(partsListingId ? { parts_listing_id: partsListingId } : {}), doc_type: docType, file_path: path });
  if (insertError) {
    await supabase.storage.from(BUCKET).remove([path]);
    throw insertError;
  }
}

/** Short-lived link so an admin (or the owner) can view a private file. */
export async function privateDocUrl(supabase: SupabaseClient, path: string): Promise<string | null> {
  const { data } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 10);
  return data?.signedUrl || null;
}

export async function deletePrivateDocs(supabase: SupabaseClient, docs: Pick<PrivateDocument, "id" | "file_path">[]) {
  if (docs.length === 0) return;
  await supabase.storage.from(BUCKET).remove(docs.map((d) => d.file_path));
  await supabase.from("private_documents").delete().in("id", docs.map((d) => d.id));
}
