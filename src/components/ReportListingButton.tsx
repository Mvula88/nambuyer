"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Flag, X } from "lucide-react";
import { createClient } from "@/lib/supabase-client";
import { useAuth } from "@/lib/useAuth";
import { authHref, useHasAccount } from "@/lib/accountMemory";
import { errorMessage, reportReasonLabels } from "@/lib/utils";
import { ReportReason } from "@/types";

export default function ReportListingButton({ listingId }: { listingId: string }) {
  const { user } = useAuth();
  const hasAccount = useHasAccount();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason | "">("");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const start = () => {
    if (!user) {
      router.push(authHref(hasAccount, `/cars/${listingId}`));
      return;
    }
    setOpen(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason || !user) return;
    setBusy(true);
    setError("");
    const { error: insertError } = await createClient()
      .from("listing_reports")
      .insert({ listing_id: listingId, reporter_id: user.id, reason, details: details.trim() || null });
    setBusy(false);
    if (insertError) {
      // Unique (listing, reporter): treat a repeat report as already received
      if (insertError.code === "23505") {
        setDone(true);
        return;
      }
      setError(errorMessage(insertError));
      return;
    }
    setDone(true);
  };

  return (
    <>
      <button onClick={start} className="inline-flex items-center gap-1.5 py-1.5 text-xs text-stone-500 hover:text-red-600">
        <Flag className="w-3.5 h-3.5" />
        Report this listing
      </button>

      {open && (
        <div className="fixed inset-0 z-[60] bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => setOpen(false)}>
          <div className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl p-5 max-h-[90dvh] overflow-y-auto overscroll-contain" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <p className="font-semibold text-ink">Report this listing</p>
              <button onClick={() => setOpen(false)} className="p-2 -m-2 text-stone-400 hover:text-stone-900" aria-label="Close">
                <X className="w-5 h-5" />
              </button>
            </div>

            {done ? (
              <div className="space-y-4">
                <p className="text-sm text-stone-700">
                  Thank you. Our team will look at this listing. We don&apos;t tell the seller who reported it.
                </p>
                <button onClick={() => setOpen(false)} className="w-full py-3 sm:py-2.5 rounded-lg bg-brand-600 text-white text-sm font-semibold">
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-3">
                <div className="space-y-1.5">
                  {(Object.keys(reportReasonLabels) as ReportReason[]).map((r) => (
                    <label
                      key={r}
                      className={`flex items-center gap-2.5 px-3 py-2.5 sm:py-2 rounded-lg border text-sm cursor-pointer ${
                        reason === r ? "border-red-400 bg-red-50 text-red-800" : "border-stone-200 hover:border-stone-300"
                      }`}
                    >
                      <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} className="accent-red-600" />
                      {reportReasonLabels[r]}
                    </label>
                  ))}
                </div>
                <textarea
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  maxLength={1000}
                  rows={3}
                  placeholder="Tell us more (optional)"
                  className="w-full bg-white border border-stone-300 rounded px-3 py-2 text-sm resize-none focus:outline-none focus:border-brand-500"
                />
                {error && <p className="text-sm text-red-600">{error}</p>}
                <button
                  type="submit"
                  disabled={!reason || busy}
                  className="w-full py-3 sm:py-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold disabled:bg-stone-300"
                >
                  {busy ? "Sending..." : "Send report"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
