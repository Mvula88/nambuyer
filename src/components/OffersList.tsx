"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase-client";
import { errorMessage, formatCurrency, formatDateTime } from "@/lib/utils";
import { Bid } from "@/types";
import { BidStatusBadge } from "./StatusBadge";

export type BidWithBidder = Bid & {
  bidder: { full_name: string; location: string | null; verification_status?: string } | null;
};

const idLabels: Record<string, { text: string; className: string }> = {
  verified: { text: "ID checked", className: "text-brand-700" },
  pending: { text: "ID sent", className: "text-stone-500" },
};

/** Seller's view of offers on a listing, with accept / decline buttons. */
export default function OffersList({
  bids,
  canRespond,
  canAccept = true,
  onChanged,
  chatLinks,
}: {
  bids: BidWithBidder[];
  canRespond: boolean;
  /** False until the seller has uploaded their ID (declining is still allowed) */
  canAccept?: boolean;
  onChanged: () => void;
  /** Map of bidder id -> conversation id, to link to existing chats */
  chatLinks?: Record<string, string>;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  const respond = async (bid: BidWithBidder, accept: boolean) => {
    if (accept && !confirm(`Accept ${formatCurrency(bid.amount)} from ${bid.bidder?.full_name || "this buyer"}? The car will be marked as sold.`)) {
      return;
    }
    setBusy(bid.id);
    setError("");
    const { error: rpcError } = await createClient().rpc("respond_to_bid", { p_bid_id: bid.id, p_accept: accept });
    if (rpcError) setError(errorMessage(rpcError));
    setBusy(null);
    onChanged();
  };

  if (bids.length === 0) {
    return <p className="text-sm text-stone-400">No offers yet.</p>;
  }

  return (
    <div className="space-y-2">
      {error && <p className="text-sm text-red-600">{error}</p>}
      {bids.map((bid) => (
        <div key={bid.id} className="border border-stone-200 rounded-lg p-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-bold text-stone-900">{formatCurrency(bid.amount)}</p>
              <p className="text-xs text-stone-500 break-words">
                {bid.bidder?.full_name || "Buyer"}
                {bid.bidder?.location ? ` · ${bid.bidder.location}` : ""} · {formatDateTime(bid.created_at)}
              </p>
              {bid.bidder?.verification_status && idLabels[bid.bidder.verification_status] && (
                <p className={`text-xs font-medium ${idLabels[bid.bidder.verification_status].className}`}>
                  {idLabels[bid.bidder.verification_status].text}
                </p>
              )}
            </div>
            <BidStatusBadge status={bid.status} />
          </div>
          {bid.message && <p className="text-sm text-stone-600 mt-2 break-words">&ldquo;{bid.message}&rdquo;</p>}
          <div className="flex flex-wrap items-center gap-2 mt-3">
            {canRespond && bid.status === "pending" && (
              <>
                <button
                  onClick={() => respond(bid, true)}
                  disabled={busy === bid.id || !canAccept}
                  title={canAccept ? undefined : "Upload your ID first"}
                  className="px-4 py-2 lg:px-3 lg:py-1.5 rounded bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold disabled:opacity-50"
                >
                  Accept
                </button>
                <button
                  onClick={() => respond(bid, false)}
                  disabled={busy === bid.id}
                  className="px-4 py-2 lg:px-3 lg:py-1.5 rounded border border-stone-300 hover:bg-stone-50 text-stone-700 text-xs font-semibold disabled:opacity-50"
                >
                  Decline
                </button>
              </>
            )}
            {chatLinks?.[bid.bidder_id] && (
              <Link href={`/messages/${chatLinks[bid.bidder_id]}`} className="py-1.5 lg:py-0 text-xs text-brand-600 font-medium">
                Open chat
              </Link>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
