"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase-client";
import { errorMessage, removalReasonLabels } from "@/lib/utils";
import { RemovalReason } from "@/types";

const inputClass =
  "w-full bg-white border border-stone-300 rounded px-3 py-2 text-stone-900 placeholder-stone-400 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-sm";

/** Sellers ask to remove a listing with a reason; an admin approves it. */
export default function RemoveListingRequest({
  listingId,
  live,
  onSent,
}: {
  listingId: string;
  live: boolean;
  onSent: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<RemovalReason | "">("");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="px-3 py-2 rounded border border-red-200 text-red-600 text-sm hover:bg-red-50"
      >
        Remove listing
      </button>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason) return setError("Please choose a reason.");
    if (reason === "other" && !details.trim()) return setError("Please tell us why.");
    setBusy(true);
    setError("");
    const { error: rpcError } = await createClient().rpc("request_listing_removal", {
      p_listing_id: listingId,
      p_reason: reason,
      p_details: details.trim() || null,
    });
    setBusy(false);
    if (rpcError) return setError(errorMessage(rpcError));
    setOpen(false);
    onSent();
  };

  return (
    <form onSubmit={submit} className="w-full mt-1 border border-stone-200 rounded-lg p-3 space-y-3 bg-stone-50">
      <div>
        <p className="text-sm font-medium text-stone-900">Why do you want to remove this listing?</p>
        <p className="text-xs text-stone-500 mt-0.5">
          Our team reviews removal requests.{live ? " Your car stays visible to buyers until then." : ""}
          {live && " Sold it already? \"Mark as sold\" is quicker."}
        </p>
      </div>
      <div className="space-y-1.5">
        {(Object.keys(removalReasonLabels) as RemovalReason[]).filter((r) => live || r !== "sold_nambuyer").map((r) => (
          <label key={r} className="flex items-start gap-2 text-sm text-stone-700 cursor-pointer">
            <input
              type="radio"
              name="removal_reason"
              value={r}
              checked={reason === r}
              onChange={() => setReason(r)}
              className="mt-0.5 accent-brand-600"
            />
            {removalReasonLabels[r]}
          </label>
        ))}
      </div>
      <textarea
        value={details}
        onChange={(e) => setDetails(e.target.value)}
        rows={2}
        maxLength={1000}
        placeholder={reason === "other" ? "Tell us why (required)" : "Anything else we should know? (optional)"}
        className={`${inputClass} resize-none`}
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={busy}
          className="px-3 py-2 rounded bg-red-600 hover:bg-red-700 text-white text-sm font-medium disabled:opacity-50"
        >
          {busy ? "Sending..." : "Send removal request"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="px-3 py-2 rounded text-sm text-stone-600 hover:bg-stone-100">
          Cancel
        </button>
      </div>
    </form>
  );
}
