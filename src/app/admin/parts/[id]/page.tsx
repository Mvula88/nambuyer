"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase-client";
import { errorMessage, formatCurrency, formatDateTime } from "@/lib/utils";
import { partConditionLabels, partsStatusColors, partsStatusLabels, partsTitle, yearRange } from "@/lib/parts";
import PrivateDocViewer from "@/components/PrivateDocViewer";
import { PartsListingFull, PrivateDocument } from "@/types";

type Row = PartsListingFull & {
  seller: { id: string; full_name: string; location: string | null; created_at: string; verification_status: string } | null;
};

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-stone-400 text-xs">{label}</p>
      <p className="font-medium text-stone-900 break-words">{value || "—"}</p>
    </div>
  );
}

export default function AdminPartsDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [listing, setListing] = useState<Row | null>(null);
  const [docs, setDocs] = useState<PrivateDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const supabase = createClient();
    const [{ data }, { data: d }] = await Promise.all([
      supabase
        .from("parts_listings")
        .select("*, parts_items(*), parts_photos(*), seller:profiles!parts_listings_seller_id_fkey(id, full_name, location, created_at, verification_status)")
        .eq("id", id)
        .maybeSingle(),
      supabase.from("private_documents").select("*").eq("parts_listing_id", id).order("created_at"),
    ]);
    setListing(data as Row | null);
    setDocs((d as PrivateDocument[]) || []);
    setLoading(false);
  }, [id]);

  useEffect(() => {
    // Async fetch: state is set after the request resolves
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const act = async (action: "approve" | "reject" | "remove") => {
    if ((action === "reject" || action === "remove") && !reason.trim()) {
      setMessage("Write a reason first. The seller sees it.");
      return;
    }
    if (action === "approve" && listing?.kind === "stripping" && docs.length === 0 && !window.confirm("There is no car check photo. Approve anyway?")) return;
    setSaving(true);
    setMessage("");
    const { error } = await createClient().rpc("review_parts_listing", { p_listing: id, p_action: action, p_reason: reason.trim() || null });
    if (error) setMessage(errorMessage(error));
    else {
      setMessage(action === "approve" ? "Approved. The seller was notified." : action === "reject" ? "Rejected. The seller was notified." : "Taken down. The seller was notified.");
      setReason("");
      await load();
    }
    setSaving(false);
  };

  if (loading) return <div className="p-10 text-center text-stone-400">Loading...</div>;
  if (!listing) return <div className="p-10 text-center text-stone-400">Listing not found.</div>;

  const items = [...listing.parts_items].sort((a, b) => a.position - b.position);
  const photos = [...listing.parts_photos].sort((a, b) => a.position - b.position);
  const stripping = listing.kind === "stripping";

  return (
    <div className="max-w-5xl">
      <Link href="/admin/parts" className="text-sm text-stone-500 hover:text-stone-900">
        ← Parts
      </Link>
      <div className="mt-2 mb-6 flex flex-wrap items-center gap-3">
        <h1 className="text-[22px] md:text-[28px] font-bold text-stone-900">{partsTitle(listing, items)}</h1>
        <span className={`text-[11px] font-medium px-2 py-0.5 rounded ${partsStatusColors[listing.status]}`}>{partsStatusLabels[listing.status]}</span>
        <Link href={`/parts/${listing.id}`} className="text-sm font-medium text-brand-600">
          View public page →
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-stone-200 p-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
              <Field label="Type" value={stripping ? "Stripping car" : "Single part"} />
              <Field label="Make / model" value={`${listing.make} ${listing.model}`} />
              <Field label={stripping ? "Year" : "Fits years"} value={yearRange(listing)} />
              {stripping && <Field label="Engine" value={listing.engine} />}
              {stripping && <Field label="Gearbox" value={listing.transmission} />}
              {!stripping && <Field label="Condition" value={listing.part_condition ? partConditionLabels[listing.part_condition] : null} />}
              <Field label="Town" value={listing.location} />
              <Field label="Phone (public)" value={listing.contact_phone} />
              <Field label="Listed" value={formatDateTime(listing.created_at)} />
              <Field label="Seller confirmed" value={formatDateTime(listing.checked_at)} />
            </div>
            {listing.description && <p className="mt-4 text-sm text-stone-700 whitespace-pre-line">{listing.description}</p>}
            {listing.rejection_reason && <p className="mt-4 text-sm text-red-700">Reason given: {listing.rejection_reason}</p>}
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 p-5">
            <p className="text-sm font-semibold text-stone-900 mb-3">Photos ({photos.length})</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {photos.map((p) => (
                <a key={p.id} href={p.photo_url} target="_blank" rel="noopener noreferrer" className="block aspect-[4/3] rounded-lg overflow-hidden bg-stone-100">
                  <img src={p.photo_url} alt="" className="w-full h-full object-cover" />
                </a>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 p-5">
            <p className="text-sm font-semibold text-stone-900 mb-3">Parts ({items.filter((i) => i.available).length} available)</p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-sm">
              {items.map((i) => (
                <li key={i.id} className={`flex justify-between gap-2 ${i.available ? "text-stone-900" : "text-stone-400 line-through"}`}>
                  <span>{i.label}</span>
                  <span>{i.price != null ? formatCurrency(i.price) : "quote"}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="space-y-6">
          {stripping && (
            <div className="bg-white rounded-2xl border border-stone-200 p-5">
              <p className="text-sm font-semibold text-stone-900 mb-1">Car check photo</p>
              <p className="text-xs text-stone-500 mb-3">
                Licence disc or VIN. Check it matches the car in the photos. If anything looks off (no disc, scratched-off VIN), reject it.
              </p>
              <PrivateDocViewer docs={docs} />
            </div>
          )}

          <div className="bg-white rounded-2xl border border-stone-200 p-5">
            <p className="text-sm font-semibold text-stone-900">Seller</p>
            <p className="text-sm text-stone-700 mt-1">{listing.seller?.full_name || "—"}</p>
            <p className="text-xs text-stone-500">
              {listing.seller?.location || "—"} · member since {listing.seller ? formatDateTime(listing.seller.created_at) : "—"} · ID{" "}
              {listing.seller?.verification_status === "verified" ? "checked" : listing.seller?.verification_status === "pending" ? "sent" : "not sent"}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3">
            <p className="text-sm font-semibold text-stone-900">Actions</p>
            {message && <p className="text-sm text-brand-700">{message}</p>}
            {listing.status === "pending" && (
              <button onClick={() => act("approve")} disabled={saving} className="w-full bg-brand-600 hover:bg-brand-700 text-white font-semibold py-2.5 rounded-xl text-sm disabled:opacity-50">
                Approve
              </button>
            )}
            {listing.status !== "removed" && (
              <>
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={2}
                  placeholder="Reason (the seller sees it)"
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-sm"
                />
                <div className="flex gap-2">
                  {listing.status === "pending" && (
                    <button onClick={() => act("reject")} disabled={saving} className="flex-1 border border-red-300 text-red-700 hover:bg-red-50 font-semibold py-2 rounded-xl text-sm disabled:opacity-50">
                      Reject
                    </button>
                  )}
                  {listing.status !== "pending" && (
                    <button onClick={() => act("remove")} disabled={saving} className="flex-1 border border-red-300 text-red-700 hover:bg-red-50 font-semibold py-2 rounded-xl text-sm disabled:opacity-50">
                      Take down
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
