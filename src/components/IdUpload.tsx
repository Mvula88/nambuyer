"use client";

import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase-client";
import { uploadPrivateDoc } from "@/lib/privateDocs";
import { errorMessage } from "@/lib/utils";
import DocPicker from "./DocPicker";

/**
 * True when the user has no ID on file yet. Making or accepting an offer needs an
 * uploaded ID; it doesn't have to be checked yet (our team checks it afterwards).
 */
export function needsId(status: string | null | undefined) {
  return status !== "pending" && status !== "verified";
}

/** Upload a photo of a Namibian ID or passport. Calls onDone once it is sent. */
export default function IdUpload({
  userId,
  title,
  reason,
  rejected,
  onDone,
}: {
  userId: string;
  title: string;
  reason: string;
  /** The last ID sent could not be verified */
  rejected?: boolean;
  onDone: () => void;
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [selfie, setSelfie] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      const supabase = createClient();
      // Selfie first: the ID upload puts the member in the admin queue, so it goes last
      for (const f of selfie) await uploadPrivateDoc(supabase, userId, f, "selfie");
      for (const f of files) await uploadPrivateDoc(supabase, userId, f, "id_document");
      setFiles([]);
      setSelfie([]);
      onDone();
    } catch (err) {
      setError(errorMessage(err, "Upload failed. Please try again."));
    }
    setBusy(false);
  };

  return (
    <div className="space-y-3">
      <p className="font-semibold text-stone-900 flex items-center gap-2 text-sm">
        <ShieldCheck className="w-5 h-5 text-brand-600 shrink-0" />
        {title}
      </p>
      <p className="text-sm text-stone-600">{reason}</p>
      {rejected && <p className="text-sm text-red-600">We could not verify the last ID you sent. Please send a clear photo of your ID and a new selfie.</p>}
      <div className="space-y-1.5">
        <p className="text-sm font-medium text-stone-800">1. Your ID or passport</p>
        <p className="text-xs text-stone-500">The page with your photo and name. Make sure every line is readable.</p>
        <DocPicker files={files} onChange={setFiles} max={2} showNotice={false} label="Add photo of your ID or passport" />
      </div>
      <div className="space-y-1.5">
        <p className="text-sm font-medium text-stone-800">2. A selfie</p>
        <p className="text-xs text-stone-500">
          So we can see it&apos;s really you. Face the camera in good light, without sunglasses or a hat.
        </p>
        <DocPicker files={selfie} onChange={setSelfie} max={1} photosOnly capture="user" label="Take a selfie" />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {files.length > 0 && selfie.length === 0 && <p className="text-xs text-stone-500">Now take a selfie to continue.</p>}
      {files.length > 0 && selfie.length > 0 && (
        <button
          type="button"
          onClick={submit}
          disabled={busy}
          className="w-full py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold disabled:bg-stone-300"
        >
          {busy ? "Uploading..." : "Send ID"}
        </button>
      )}
    </div>
  );
}
