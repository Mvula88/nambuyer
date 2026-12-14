"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase-client";
import { editableFieldLabels, errorMessage, formatDateTime, formatListingField, listingTitle, removalReasonLabels } from "@/lib/utils";
import { EditableListingField, Listing, ListingRequest } from "@/types";
import StatusBadge from "@/components/StatusBadge";

type RequestRow = ListingRequest & {
  listing: Pick<Listing, "id" | "year" | "make" | "model" | "status" | "bid_count"> | null;
  seller: { full_name: string } | null;
};

const statusStyles: Record<ListingRequest["status"], string> = {
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  approved: "bg-brand-50 text-brand-700 border-brand-200",
  declined: "bg-red-50 text-red-700 border-red-200",
  cancelled: "bg-stone-100 text-stone-500 border-stone-200",
};

function RequestCard({ r, onChanged }: { r: RequestRow; onChanged: (error?: string) => void }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const review = async (approve: boolean) => {
    if (!approve && !note.trim()) return onChanged("Failed: please give the seller a reason for declining.");
    if (approve && r.kind === "removal" && !confirm("Remove this listing? Buyers will no longer see it. It stays in your records as withdrawn."))
      return;
    setBusy(true);
    const { error } = await createClient().rpc("review_listing_request", {
      p_request_id: r.id,
      p_approve: approve,
      p_note: note.trim() || null,
    });
    setBusy(false);
    onChanged(error ? `Failed: ${errorMessage(error)}` : undefined);
  };

  const fields = Object.keys(r.changes || {}) as EditableListingField[];

  return (
    <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0 break-words">
          <p className="font-semibold text-stone-900">{r.kind === "edit" ? "Edit request" : "Removal request"}</p>
          {r.listing ? (
            <Link href={`/admin/listings/${r.listing.id}`} className="text-sm text-brand-600 font-medium">
              {listingTitle(r.listing)}
            </Link>
          ) : (
            <p className="text-sm text-stone-400">Listing deleted</p>
          )}
          <p className="text-xs text-stone-400 mt-1">
            By {r.seller?.full_name || "the seller"} · {formatDateTime(r.created_at)}
            {r.listing && r.listing.bid_count > 0 && (
              <span className="ml-2 text-amber-700 font-semibold">
                {r.listing.bid_count} open offer{r.listing.bid_count === 1 ? "" : "s"}
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {r.listing && <StatusBadge status={r.listing.status} />}
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border capitalize ${statusStyles[r.status]}`}>{r.status}</span>
        </div>
      </div>

      {r.kind === "removal" && (
        <div className="mt-3 text-sm bg-stone-50 rounded-lg p-3">
          <p className="font-medium text-stone-900">{r.reason ? removalReasonLabels[r.reason] : "No reason given"}</p>
          {r.details && <p className="text-stone-700 mt-1 whitespace-pre-line break-words">{r.details}</p>}
        </div>
      )}

      {r.kind === "edit" && (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-stone-400">
                <th className="font-normal py-1 pr-3">Field</th>
                <th className="font-normal py-1 pr-3">Now</th>
                <th className="font-normal py-1">Seller wants</th>
              </tr>
            </thead>
            <tbody>
              {fields.map((f) => (
                <tr key={f} className="border-t border-stone-100 align-top">
                  <td className="py-2 pr-3 text-stone-500 whitespace-nowrap">{editableFieldLabels[f] ?? f}</td>
                  <td className="py-2 pr-3 text-stone-500 line-through decoration-stone-300 whitespace-pre-line break-words">
                    {formatListingField(f, r.previous?.[f])}
                  </td>
                  <td className="py-2 font-medium text-stone-900 whitespace-pre-line break-words">{formatListingField(f, r.changes?.[f])}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {r.details && (
            <p className="mt-2 text-sm text-stone-700 bg-stone-50 rounded-lg p-3 whitespace-pre-line break-words">
              <span className="text-stone-400">Seller&apos;s note: </span>
              {r.details}
            </p>
          )}
        </div>
      )}

      {r.status !== "pending" && r.admin_note && (
        <p className="mt-3 text-xs text-stone-500">
          Team note: <span className="text-stone-700">{r.admin_note}</span>
          {r.reviewed_at && ` · ${formatDateTime(r.reviewed_at)}`}
        </p>
      )}

      {r.status === "pending" && (
        <div className="mt-4 space-y-2">
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            maxLength={1000}
            placeholder="Note to the seller (required if you decline)"
            className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-2.5 text-sm resize-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500/40"
          />
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => review(true)}
              disabled={busy}
              className={`flex-1 sm:flex-none px-4 py-2.5 sm:py-2 rounded-xl text-white text-sm font-semibold disabled:opacity-50 ${
                r.kind === "removal" ? "bg-red-600 hover:bg-red-700" : "bg-brand-600 hover:bg-brand-700"
              }`}
            >
              {r.kind === "removal" ? "Approve & remove listing" : "Approve changes"}
            </button>
            <button
              onClick={() => review(false)}
              disabled={busy}
              className="flex-1 sm:flex-none px-4 py-2.5 sm:py-2 rounded-xl border border-stone-300 text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
            >
              Decline
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminRequestsPage() {
  const [filter, setFilter] = useState<"pending" | "all">("pending");
  const [requests, setRequests] = useState<RequestRow[] | null>(null);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    let q = createClient()
      .from("listing_requests")
      .select(
        "*, listing:listings(id, year, make, model, status, bid_count), seller:profiles!listing_requests_seller_id_fkey(full_name)"
      )
      .order("created_at", { ascending: false })
      .limit(200);
    if (filter === "pending") q = q.eq("status", "pending");
    const { data } = await q;
    setRequests((data as RequestRow[]) || []);
  }, [filter]);

  useEffect(() => {
    // Async fetch: state is set after the request resolves
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  return (
    <div>
      <div className="mb-6 flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-[22px] md:text-[28px] font-bold text-stone-900">Seller requests</h1>
          <p className="text-stone-500 text-sm mt-1">Changes and removals sellers asked for on their listings</p>
        </div>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as "pending" | "all")}
          className="bg-white border border-stone-200 rounded-xl px-4 py-2.5 sm:py-2 text-sm"
        >
          <option value="pending">Waiting for review</option>
          <option value="all">All requests</option>
        </select>
      </div>

      {message && <div className="p-3 rounded-xl mb-4 text-sm break-words bg-red-50 border border-red-200 text-red-600">{message}</div>}

      {requests === null ? (
        <p className="text-stone-400">Loading...</p>
      ) : requests.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center text-stone-400">No requests waiting. All clear.</div>
      ) : (
        <div className="space-y-3">
          {requests.map((r) => (
            <RequestCard
              key={r.id}
              r={r}
              onChanged={(err) => {
                setMessage(err || "");
                if (!err) load();
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
