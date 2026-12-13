"use client";

import { useState } from "react";
import { ImageOff } from "lucide-react";
import { createClient } from "@/lib/supabase-client";
import { uploadListingPhotos } from "@/lib/listingPhotos";
import PhotoUploader from "./PhotoUploader";

const MAX_PHOTOS = 10;

/**
 * Seller's own listing, before it is approved: add photos that are missing
 * (e.g. when the upload failed, or our team asked for more).
 */
export default function PhotosPanel({
  listingId,
  userId,
  existing,
  nextPosition,
  needed,
  onChanged,
}: {
  listingId: string;
  userId: string;
  /** Photos the listing already has */
  existing: number;
  /** Position for the first new photo (after the current ones) */
  nextPosition: number;
  /** Photos a listing like this needs */
  needed: number;
  onChanged: () => void;
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const room = MAX_PHOTOS - existing;

  if (room <= 0) return null;

  const upload = async () => {
    setBusy(true);
    setError("");
    const failed = await uploadListingPhotos(createClient(), userId, listingId, files, nextPosition);
    setBusy(false);
    if (failed === files.length) {
      setError("The photos did not upload. Please check your internet connection and try again.");
      return;
    }
    setFiles([]);
    if (failed) setError(`${failed} photo${failed > 1 ? "s" : ""} did not upload. Please add ${failed > 1 ? "them" : "it"} again.`);
    onChanged();
  };

  const short = Math.max(0, needed - existing);

  return (
    <div className="space-y-3">
      {short > 0 && (
        <p className="flex items-start gap-2 text-sm text-stone-800">
          <ImageOff className="w-4 h-4 mt-0.5 shrink-0 text-amber-600" />
          {existing === 0
            ? `Your listing has no photos yet. Please add at least ${needed} clear photos of the car.`
            : `Please add ${short} more photo${short > 1 ? "s" : ""} of the car.`}
        </p>
      )}
      <PhotoUploader photos={files} onPhotosChange={setFiles} max={room} minimum={0} />
      {error && <p className="text-sm text-red-600">{error}</p>}
      {files.length > 0 && (
        <button
          onClick={upload}
          disabled={busy}
          className="w-full py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold disabled:bg-stone-300"
        >
          {busy ? "Uploading..." : `Upload ${files.length} photo${files.length > 1 ? "s" : ""}`}
        </button>
      )}
    </div>
  );
}
