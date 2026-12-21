"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase-client";
import { errorMessage, formatCurrency, formatDateTime } from "@/lib/utils";
import { partConditionLabels, partsStatusColors, partsStatusLabels, partsTitle, yearRange } from "@/lib/parts";
import PrivateDocViewer from "@/components/PrivateDocViewer";
import SortablePhotoGrid from "@/components/SortablePhotoGrid";
import { postPartsToFacebook } from "../facebook-actions";
import { PartsListingFull, PrivateDocument } from "@/types";

type FacebookPost = { id: string; post_id: string; automatic: boolean; created_at: string };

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
  const [photoSaving, setPhotoSaving] = useState(false);
  const [fbPosts, setFbPosts] = useState<FacebookPost[]>([]);
  const [fbOnApprove, setFbOnApprove] = useState(true);
  const [fbPosting, setFbPosting] = useState(false);
  // Bumped by every load and every photo reorder, so a slow older load can't undo a newer change
  const loadSeq = useRef(0);

  const load = useCallback(async () => {
    const seq = ++loadSeq.current;
    const supabase = createClient();
    const [{ data }, { data: d }, { data: fb }] = await Promise.all([
      supabase
        .from("parts_listings")
        .select("*, parts_items(*), parts_photos(*), seller:profiles!parts_listings_seller_id_fkey(id, full_name, location, created_at, verification_status)")
        .eq("id", id)
        .maybeSingle(),
      supabase.from("private_documents").select("*").eq("parts_listing_id", id).order("created_at"),
      supabase.from("facebook_posts").select("id, post_id, automatic, created_at").eq("parts_listing_id", id).order("created_at", { ascending: false }),
    ]);
    if (seq !== loadSeq.current) return;
    setListing(data as Row | null);
    setFbPosts((fb as FacebookPost[]) || []);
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
      if (action === "approve" && fbOnApprove) {
        setMessage("Approved. The seller was notified. Posting to Facebook…");
        const fb = await postPartsToFacebook(id, true);
        setMessage(
          !fb.ok
            ? `Approved, but the Facebook post didn't go out. ${fb.error}`
            : "skipped" in fb
              ? "Approved. It was already on Facebook, so it wasn't posted again."
              : `Approved and posted to Facebook.${fb.warning ? ` Note: ${fb.warning}` : ""}`
        );
      }
      await load();
    }
    setSaving(false);
  };

  const postToFacebook = async () => {
    if (fbPosts.length && !window.confirm("This listing is already on Facebook. Post it again?")) return;
    setFbPosting(true);
    setMessage("");
    const fb = await postPartsToFacebook(id);
    setMessage(!fb.ok ? `Failed: ${fb.error}` : `Posted to Facebook.${"warning" in fb && fb.warning ? ` Note: ${fb.warning}` : ""}`);
    setFbPosting(false);
    await load();
  };

  // Save a new photo order; the first photo is the cover on the Parts page
  const reorderPhotos = async (ids: string[]) => {
    if (!listing) return;
    const byId = new Map(listing.parts_photos.map((p) => [p.id, p]));
    loadSeq.current++;
    setListing({ ...listing, parts_photos: ids.map((pid, i) => ({ ...byId.get(pid)!, position: i })) });
    setPhotoSaving(true);
    setMessage("");
    const { error } = await createClient().rpc("reorder_parts_photos", { p_listing: id, p_photo_ids: ids });
    setPhotoSaving(false);
    if (error) {
      setMessage(`Failed: ${errorMessage(error)}`);
      await load();
    }
  };

  // Remove one photo from the listing and from storage. If it was the cover, the next photo takes its place.
  const removePhoto = async (photoId: string) => {
    if (!listing) return;
    const photo = listing.parts_photos.find((p) => p.id === photoId);
    if (!photo) return;
    const last = listing.parts_photos.length === 1;
    if (!window.confirm(last ? "Remove the only photo of this listing? Buyers will see no photos." : "Remove this photo from the listing? This can't be undone.")) return;
    setPhotoSaving(true);
    setMessage("");
    const supabase = createClient();
    const { error } = await supabase.from("parts_photos").delete().eq("id", photoId);
    if (error) setMessage(`Failed: ${errorMessage(error)}`);
    else {
      await supabase.storage.from("car-photos").remove([photo.photo_path]);
      setListing({ ...listing, parts_photos: listing.parts_photos.filter((p) => p.id !== photoId) });
      setMessage("Photo removed.");
    }
    setPhotoSaving(false);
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
            <div className="flex items-baseline justify-between gap-3 mb-1">
              <p className="text-sm font-semibold text-stone-900">Photos ({photos.length})</p>
              {photoSaving && <span className="text-xs text-stone-400">Saving…</span>}
            </div>
            <p className="text-xs text-stone-500 mb-3">
              Drag to reorder, tap the ☆ star to make a photo the cover, or tap × to remove one. Click a photo to open it full size. Changes save straight away.
            </p>
            <SortablePhotoGrid
              photos={photos.map((p) => ({ id: p.id, src: p.photo_url }))}
              onReorder={reorderPhotos}
              onRemove={removePhoto}
              onOpen={(pid) => {
                const url = photos.find((p) => p.id === pid)?.photo_url;
                if (url) window.open(url, "_blank", "noopener,noreferrer");
              }}
              disabled={photoSaving}
              className="grid grid-cols-3 md:grid-cols-4 gap-2"
            />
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
              <label className="flex items-center gap-2 text-sm text-stone-700 cursor-pointer">
                <input type="checkbox" checked={fbOnApprove} onChange={(e) => setFbOnApprove(e.target.checked)} className="w-4 h-4 accent-brand-600" />
                Also post to Facebook
                {fbPosts.length > 0 && <span className="text-xs text-stone-400">(already posted, won&apos;t repeat)</span>}
              </label>
            )}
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

          <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3">
            <p className="text-sm font-semibold text-stone-900">Facebook</p>
            {fbPosts.length === 0 ? (
              <p className="text-xs text-stone-500">Not posted to the NamBuyer Facebook Page yet.</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {fbPosts.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-baseline gap-x-2">
                    <a href={`https://www.facebook.com/${p.post_id}`} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-600 py-1 lg:py-0">
                      Posted {formatDateTime(p.created_at)}
                    </a>
                    <span className="text-xs text-stone-400">{p.automatic ? "on approval" : "by hand"}</span>
                  </li>
                ))}
              </ul>
            )}
            {listing.status === "active" ? (
              <button
                onClick={postToFacebook}
                disabled={fbPosting || saving}
                className="w-full py-2.5 rounded-xl bg-[#1877F2] hover:bg-[#166fe5] text-white text-sm font-semibold disabled:opacity-50"
              >
                {fbPosting ? "Posting…" : fbPosts.length ? "Post again" : "Post to Facebook"}
              </button>
            ) : (
              <p className="text-xs text-stone-400">Only live listings can be posted.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
