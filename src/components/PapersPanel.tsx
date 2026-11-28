"use client";

import { useState } from "react";
import { BadgeCheck, Clock, FileWarning } from "lucide-react";
import { createClient } from "@/lib/supabase-client";
import { uploadPrivateDoc } from "@/lib/privateDocs";
import { errorMessage } from "@/lib/utils";
import { PapersStatus } from "@/types";
import DocPicker from "./DocPicker";

/** Seller's view of their registration papers on their own listing. */
export default function PapersPanel({
  listingId,
  userId,
  status,
  onChanged,
}: {
  listingId: string;
  userId: string;
  status: PapersStatus;
  onChanged: () => void;
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const upload = async () => {
    setBusy(true);
    setError("");
    try {
      const supabase = createClient();
      for (const f of files) await uploadPrivateDoc(supabase, userId, f, "registration", listingId);
      setFiles([]);
      onChanged();
    } catch (err) {
      setError(errorMessage(err, "Upload failed. Please try again."));
    }
    setBusy(false);
  };

  if (status === "verified") {
    return (
      <p className="flex items-center gap-2 text-sm text-brand-700">
        <BadgeCheck className="w-4 h-4" /> Registration papers checked
      </p>
    );
  }

  if (status === "submitted") {
    return (
      <p className="flex items-center gap-2 text-sm text-stone-600">
        <Clock className="w-4 h-4" /> Papers received. Our team will check them.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <p className="flex items-start gap-2 text-sm text-amber-800">
        <FileWarning className="w-4 h-4 mt-0.5 shrink-0" />
        {status === "rejected"
          ? "We could not confirm your papers. Please upload a clear photo of the registration certificate showing your name."
          : "Upload your registration papers so we can show buyers a Papers checked badge."}
      </p>
      <DocPicker files={files} onChange={setFiles} label="Add registration papers" />
      {error && <p className="text-sm text-red-600">{error}</p>}
      {files.length > 0 && (
        <button
          onClick={upload}
          disabled={busy}
          className="w-full py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold disabled:bg-stone-300"
        >
          {busy ? "Uploading..." : "Upload papers"}
        </button>
      )}
    </div>
  );
}
