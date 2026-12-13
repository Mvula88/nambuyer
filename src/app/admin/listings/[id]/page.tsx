"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase-client";
import {
  damageTypeLabels,
  discountPercent,
  errorMessage,
  formatCurrency,
  formatDateTime,
  hasProblemReport,
  isWriteoff,
  listingTitle,
  natisLabels,
  writeoffLabels,
  vehicleStatusLabels,
  swapTopupLabels,
} from "@/lib/utils";
import { ListingStatus, ListingWithPhotos, PapersStatus, PrivateDocument } from "@/types";
import PrivateDocViewer from "@/components/PrivateDocViewer";
import { deletePrivateDocs } from "@/lib/privateDocs";
import StatusBadge from "@/components/StatusBadge";
import SortablePhotoGrid from "@/components/SortablePhotoGrid";
import OffersList, { BidWithBidder } from "@/components/OffersList";
import { postListingToFacebook } from "../facebook-actions";

type FacebookPost = { id: string; post_id: string; automatic: boolean; created_at: string };

type AdminListingDetail = ListingWithPhotos & {
  seller: { id: string; full_name: string; location: string | null; created_at: string; verification_status: string } | null;
};

const papersLabels: Record<PapersStatus, string> = {
  none: "Not uploaded",
  submitted: "Waiting for your check",
  verified: "Checked - badge shown to buyers",
  rejected: "Rejected - seller asked to upload again",
};

const inputClass =
  "w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-2.5 text-stone-900 placeholder-stone-400 focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500/40 input-modern text-sm";

function Field({ label, value, danger }: { label: string; value: React.ReactNode; danger?: boolean }) {
  return (
    <div className="min-w-0">
      <p className="text-stone-400 text-xs">{label}</p>
      <p className={`font-medium capitalize break-words ${danger ? "text-red-600" : "text-stone-900"}`}>{value}</p>
    </div>
  );
}

export default function AdminListingDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [listing, setListing] = useState<AdminListingDetail | null>(null);
  const [sellerPhone, setSellerPhone] = useState<string | null>(null);
  const [sellerListingCount, setSellerListingCount] = useState(0);
  const [bids, setBids] = useState<BidWithBidder[]>([]);
  const [papers, setPapers] = useState<PrivateDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [photoSaving, setPhotoSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [openRequest, setOpenRequest] = useState<"edit" | "removal" | null>(null);
  const [fbPosts, setFbPosts] = useState<FacebookPost[]>([]);
  const [fbOnApprove, setFbOnApprove] = useState(true);
  const [fbPosting, setFbPosting] = useState(false);

  const fetchData = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from("listings")
      .select("*, listing_photos(*), seller:profiles!listings_seller_id_fkey(id, full_name, location, created_at, verification_status)")
      .eq("id", id)
      .single();

    if (!data) {
      router.push("/admin/listings");
      return;
    }
    const l = data as AdminListingDetail;
    setListing(l);
    setReason(l.rejection_reason || "");

    const [{ data: contact }, { count }, { data: bidData }, { data: docData }, { data: reqData }, { data: fbData }] = await Promise.all([
      supabase.from("profile_contacts").select("phone").eq("user_id", l.seller_id).single(),
      supabase.from("listings").select("id", { count: "exact", head: true }).eq("seller_id", l.seller_id),
      supabase
        .from("bids")
        .select("*, bidder:profiles!bids_bidder_id_fkey(full_name, location, verification_status)")
        .eq("listing_id", id)
        .order("amount", { ascending: false }),
      supabase
        .from("private_documents")
        .select("*")
        .eq("listing_id", id)
        .in("doc_type", ["registration", "vehicle_id"])
        .order("created_at", { ascending: false }),
      supabase.from("listing_requests").select("kind").eq("listing_id", id).eq("status", "pending").maybeSingle(),
      supabase
        .from("facebook_posts")
        .select("id, post_id, automatic, created_at")
        .eq("listing_id", id)
        .order("created_at", { ascending: false }),
    ]);
    setFbPosts((fbData as FacebookPost[]) || []);
    setOpenRequest((reqData?.kind as "edit" | "removal") || null);
    setPapers((docData as PrivateDocument[]) || []);
    setSellerPhone(contact?.phone || null);
    setSellerListingCount(count || 0);
    setBids((bidData as BidWithBidder[]) || []);
    setLoading(false);
  }, [id, router]);

  useEffect(() => {
    // Async fetch: state is set after the request resolves
    // eslint-disable-next-line react-hooks/set-state-in-effect
fetchData();
  }, [fetchData]);

  // Back from the admin edit page
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("edited")) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMessage("Changes saved.");
      router.replace(`/admin/listings/${id}`, { scroll: false });
    }
  }, [id, router]);

  const setStatus = async (status: ListingStatus) => {
    if (status === "rejected" && !reason.trim()) {
      setMessage("Failed: please give the seller a reason for rejecting.");
      return;
    }
    setSaving(true);
    setMessage("");
    const { error } = await createClient()
      .from("listings")
      .update({ status, rejection_reason: status === "rejected" ? reason.trim() : null })
      .eq("id", id);
    if (error) {
      setMessage(`Failed: ${errorMessage(error)}`);
    } else if (status === "active" && fbOnApprove && listing?.vehicle_status !== "end_of_life") {
      setMessage("Listing approved. Posting to Facebook…");
      const fb = await postListingToFacebook(id, true);
      setMessage(
        !fb.ok
          ? `Failed: Listing approved, but the Facebook post didn't go out. ${fb.error}`
          : "skipped" in fb
            ? "Listing approved. It was already on Facebook, so it wasn't posted again."
            : `Listing approved and posted to Facebook.${fb.warning ? ` Note: ${fb.warning}` : ""}`
      );
    } else {
      setMessage(`Listing marked as ${status}.`);
    }
    setSaving(false);
    fetchData();
  };

  const postToFacebook = async () => {
    if (fbPosts.length && !confirm("This car is already on Facebook. Post it again?")) return;
    setFbPosting(true);
    setMessage("");
    const fb = await postListingToFacebook(id);
    setMessage(
      !fb.ok
        ? `Failed: ${fb.error}`
        : `Posted to Facebook.${"warning" in fb && fb.warning ? ` Note: ${fb.warning}` : ""}`
    );
    setFbPosting(false);
    fetchData();
  };

  const setPapersStatus = async (papers_status: PapersStatus) => {
    setSaving(true);
    setMessage("");
    const { error } = await createClient().from("listings").update({ papers_status }).eq("id", id);
    setMessage(
      error
        ? `Failed: ${errorMessage(error)}`
        : papers_status === "verified"
          ? "Papers marked as checked. Buyers now see the badge."
          : "Papers rejected. The seller was asked to upload them again."
    );
    setSaving(false);
    fetchData();
  };

  const askForDocuments = async () => {
    setSaving(true);
    setMessage("");
    const { error } = await createClient().rpc("request_listing_documents", { p_listing: id });
    setMessage(error ? `Failed: ${errorMessage(error)}` : "The seller was asked (on NamBuyer and by email) to add the missing documents.");
    setSaving(false);
  };

  // Save a new photo order; the first photo becomes the cover everywhere on the site
  const reorderPhotos = async (ids: string[]) => {
    if (!listing) return;
    const previous = listing.listing_photos;
    const pos = new Map(ids.map((pid, i) => [pid, i]));
    setListing({ ...listing, listing_photos: previous.map((p) => ({ ...p, position: pos.get(p.id) ?? p.position })) });
    setPhotoSaving(true);
    setMessage("");
    const { error } = await createClient().rpc("reorder_listing_photos", { p_listing: id, p_photo_ids: ids });
    setPhotoSaving(false);
    if (error) {
      setListing((l) => (l ? { ...l, listing_photos: previous } : l));
      setMessage(`Failed: ${errorMessage(error)}`);
    }
  };

  // Remove one photo from the listing and from storage. If it was the cover, the next photo takes its place.
  const removePhoto = async (photoId: string) => {
    if (!listing) return;
    const photo = listing.listing_photos.find((p) => p.id === photoId);
    if (!photo) return;
    const last = listing.listing_photos.length === 1;
    if (!confirm(last ? "Remove the only photo of this listing? Buyers will see no photos." : "Remove this photo from the listing? This can't be undone.")) {
      return;
    }
    setPhotoSaving(true);
    setMessage("");
    const supabase = createClient();
    const { error } = await supabase.from("listing_photos").delete().eq("id", photoId);
    if (error) {
      setMessage(`Failed: ${errorMessage(error)}`);
    } else {
      await supabase.storage.from("car-photos").remove([photo.photo_path]);
      setListing({ ...listing, listing_photos: listing.listing_photos.filter((p) => p.id !== photoId) });
      setMessage("Photo removed.");
    }
    setPhotoSaving(false);
  };

  const deleteListing = async () => {
    if (!listing || !confirm("Permanently delete this listing, its photos, papers, offers and chats?")) return;
    const supabase = createClient();
    const paths = listing.listing_photos.map((p) => p.photo_path);
    if (paths.length) await supabase.storage.from("car-photos").remove(paths);
    await deletePrivateDocs(supabase, papers);
    const { error } = await supabase.from("listings").delete().eq("id", id);
    if (error) {
      setMessage(`Failed: ${errorMessage(error)}`);
      return;
    }
    router.push("/admin/listings");
  };

  if (loading || !listing) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-stone-400">Loading listing...</p>
      </div>
    );
  }

  const photos = [...listing.listing_photos].sort((a, b) => a.position - b.position);
  const discount = discountPercent(listing);
  const damaged = listing.vehicle_status === "accident_damaged";
  const scrap = listing.vehicle_status === "end_of_life";
  const registrationDocs = papers.filter((d) => d.doc_type === "registration");
  const carCheckDocs = papers.filter((d) => d.doc_type === "vehicle_id");
  // A car can't go live until both the papers and the car check photo are in
  const missingDocs = [
    registrationDocs.length === 0 && "registration certificate",
    carCheckDocs.length === 0 && "car check photo (licence disc or VIN)",
  ].filter(Boolean) as string[];
  const canApprove = scrap || missingDocs.length === 0;
  // For when the documents are in, just not in the right slots, and the admin is satisfied
  const approveAnyway = () => {
    if (!confirm(`Approve without the ${missingDocs.join(" and ")}? Only do this if you are satisfied the seller owns this car.`)) return;
    setStatus("active");
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between flex-wrap gap-3">
        <div className="min-w-0">
          <Link href="/admin/listings" className="text-sm text-brand-600 hover:text-brand-700 mb-1 inline-block py-1 lg:py-0">
            &larr; Back to Listings
          </Link>
          <h1 className="text-2xl font-bold text-stone-900 break-words">{listingTitle(listing)}</h1>
          <p className="text-stone-400 text-sm">Submitted {formatDateTime(listing.created_at)}</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {scrap ? (
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-stone-900 text-white">
              Scrap · {listing.status === "sold" ? "deal done" : listing.status === "rejected" ? "not interested" : "open"}
            </span>
          ) : (
            <>
              <StatusBadge status={listing.status} />
              {listing.sold_via && (
                <span className="text-xs text-stone-500">
                  {listing.sold_via === "nambuyer" ? "Sold through NamBuyer" : "Sold elsewhere"}
                </span>
              )}
              <Link href={`/cars/${listing.id}`} className="text-sm text-brand-600 font-medium py-2 lg:py-0">
                View public page
              </Link>
            </>
          )}
        </div>
      </div>

      {openRequest && (
        <div className="p-3 rounded-xl mb-6 text-sm bg-white border border-stone-200 border-l-4 border-l-amber-500 text-stone-800 flex flex-wrap items-center gap-2">
          The seller has {openRequest === "edit" ? "asked to change this listing" : "asked to remove this listing"}.
          <Link href="/admin/requests" className="font-semibold underline">
            Review request
          </Link>
        </div>
      )}

      {message && (
        <div
          className={`p-3 rounded-xl mb-6 text-sm break-words ${
            message.startsWith("Failed")
              ? "bg-red-50 border border-red-200 text-red-600"
              : "bg-brand-50 border border-brand-200 text-brand-600"
          }`}
        >
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="lg:col-span-2 space-y-4 sm:space-y-6 min-w-0">
          <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 shadow-sm">
            <div className="flex items-baseline justify-between gap-3 mb-1">
              <h2 className="font-semibold text-stone-900 text-sm uppercase tracking-wider">Photos ({photos.length})</h2>
              {photoSaving && <span className="text-xs text-stone-400">Saving order…</span>}
            </div>
            <p className="text-xs text-stone-500 mb-4">
              Drag to reorder, tap the ☆ star to make a photo the cover, or tap × to remove one. Changes save straight away.
            </p>
            <SortablePhotoGrid
              photos={photos.map((p) => ({ id: p.id, src: p.photo_url }))}
              onReorder={reorderPhotos}
              onRemove={removePhoto}
              onOpen={(pid) => setLightbox(photos.find((p) => p.id === pid)?.photo_url ?? null)}
              disabled={photoSaving}
              className="grid grid-cols-3 md:grid-cols-4 gap-2"
            />
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="font-semibold text-stone-900 text-sm uppercase tracking-wider">Car details</h2>
              {!scrap && (
                <Link
                  href={`/admin/listings/${listing.id}/edit`}
                  className="text-sm font-medium text-brand-600 hover:text-brand-700 border border-brand-200 hover:bg-brand-50 rounded-lg px-3 py-1.5"
                >
                  Edit details
                </Link>
              )}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
              <Field label="Make" value={listing.make} />
              <Field label="Model" value={listing.model} />
              <Field label="Year" value={listing.year} />
              <Field label="Mileage" value={`${listing.mileage.toLocaleString()} km`} />
              <Field label="Color" value={listing.color} />
              <Field label="Transmission" value={listing.transmission} />
              <Field label="Fuel" value={listing.fuel_type} />
              <Field label="Condition" value={listing.condition} />
              <Field label="Condition" value={vehicleStatusLabels[listing.vehicle_status]} danger={hasProblemReport(listing.vehicle_status)} />
              {listing.natis_status && (
                <Field
                  label="NaTIS status (seller's claim, check papers)"
                  value={natisLabels[listing.natis_status].label}
                  danger={listing.natis_status === "deregistered"}
                />
              )}
              {listing.writeoff_status && (
                <Field
                  label="Write-off (seller's claim, check papers)"
                  value={writeoffLabels[listing.writeoff_status].label}
                  danger={isWriteoff(listing)}
                />
              )}
              <Field label="Location" value={listing.location} />
              <Field label="Sale type" value={listing.sale_type === "auction" ? `Auction (${listing.auction_days || 7} days)` : "Offers"} />
              {listing.open_to_swap && (
                <Field
                  label="Open to swaps"
                  value={[listing.swap_wants, listing.swap_topup && swapTopupLabels[listing.swap_topup].buyer].filter(Boolean).join(" · ") || "Yes"}
                />
              )}
              {listing.auction_ends_at && <Field label="Auction ends" value={formatDateTime(listing.auction_ends_at)} />}
              <Field label="Asking price" value={formatCurrency(listing.asking_price)} />
              <Field label="Market value (seller's claim)" value={listing.market_value ? formatCurrency(listing.market_value) : "—"} />
              {discount && <Field label="Discount" value={`${discount}% below market`} />}
            </div>

            {hasProblemReport(listing.vehicle_status) && (
              <div className="mt-4 pt-4 border-t border-stone-100 grid grid-cols-2 gap-4 text-sm">
                {damaged && (
                  <Field label="Damage type" value={listing.damage_type ? damageTypeLabels[listing.damage_type] : "—"} danger />
                )}
                <Field label="Drivable" value={listing.is_drivable ? "Yes" : "No"} />
                {listing.damage_description && (
                  <div className="col-span-2">
                    <p className="text-stone-400 text-xs">{damaged ? "Damage description" : "Problem description"}</p>
                    <p className="text-stone-700 text-sm mt-1 whitespace-pre-line break-words">{listing.damage_description}</p>
                  </div>
                )}
              </div>
            )}
            {listing.known_issues && (
              <div className="mt-4 pt-4 border-t border-stone-100">
                <p className="text-stone-400 text-xs">Known issues</p>
                <p className="text-stone-700 text-sm mt-1 whitespace-pre-line break-words">{listing.known_issues}</p>
              </div>
            )}
            {listing.description && (
              <div className="mt-4 pt-4 border-t border-stone-100">
                <p className="text-stone-400 text-xs">Description</p>
                <p className="text-stone-700 text-sm mt-1 whitespace-pre-line break-words">{listing.description}</p>
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 shadow-sm">
            <h2 className="font-semibold text-stone-900 mb-4 text-sm uppercase tracking-wider">Offers / bids ({bids.length})</h2>
            <OffersList bids={bids} canRespond={false} onChanged={fetchData} />
          </div>
        </div>

        <div className="space-y-4 sm:space-y-6 min-w-0">
          <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 shadow-sm space-y-3">
            <h2 className="font-semibold text-stone-900 text-sm uppercase tracking-wider">
              {scrap ? "Scrap car (private lead)" : "Review"}
            </h2>
            {scrap && (
              <div className="text-sm text-stone-700 bg-stone-50 rounded-xl p-3 space-y-1">
                <p>Not shown to the public. Call the owner, then buy it or pass it to a scrap yard.</p>
                <p>
                  Papers:{" "}
                  <span className={`font-semibold ${listing.has_papers ? "text-brand-700" : "text-red-600"}`}>
                    {listing.has_papers ? "Owner has them" : "Owner has NO papers"}
                  </span>
                </p>
                {sellerPhone && (
                  <a
                    href={`https://wa.me/${sellerPhone.replace(/\D/g, "").replace(/^0/, "264")}?text=${encodeURIComponent(
                      `Hi, this is NamBuyer about your ${listingTitle(listing)} for scrap.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block py-1 lg:py-0 font-medium text-brand-600"
                  >
                    WhatsApp the owner
                  </a>
                )}
              </div>
            )}
            {scrap && listing.status === "pending" && (
              <button
                onClick={() => setStatus("sold")}
                disabled={saving}
                className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold disabled:opacity-50"
              >
                Deal done (bought / passed to scrap yard)
              </button>
            )}
            {!scrap && listing.status !== "active" && listing.status !== "sold" && (
              <>
                <button
                  onClick={() => setStatus("active")}
                  disabled={saving || !canApprove}
                  className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Approve &amp; publish
                </button>
                {!canApprove && (
                  <div className="text-sm bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 space-y-2">
                    <p>
                      Can&apos;t approve yet. Missing: <strong>{missingDocs.join(" and ")}</strong>.
                    </p>
                    <button
                      onClick={askForDocuments}
                      disabled={saving}
                      className="w-full py-2 rounded-lg bg-white border border-red-200 hover:bg-red-100 text-red-700 text-xs font-semibold disabled:opacity-50"
                    >
                      Ask the seller to add them
                    </button>
                    <button
                      onClick={approveAnyway}
                      disabled={saving}
                      className="w-full py-1.5 text-xs font-medium text-stone-500 hover:text-stone-800 underline disabled:opacity-50"
                    >
                      Approve anyway
                    </button>
                  </div>
                )}
              </>
            )}
            {!scrap && listing.status !== "active" && listing.status !== "sold" && (
              <label className="flex items-center gap-2 text-sm text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={fbOnApprove}
                  onChange={(e) => setFbOnApprove(e.target.checked)}
                  className="w-4 h-4 accent-brand-600"
                />
                Also post to Facebook
                {fbPosts.length > 0 && <span className="text-xs text-stone-400">(already posted, won&apos;t repeat)</span>}
              </label>
            )}
            <div>
              <label className="block text-xs text-stone-500 mb-1">
                {scrap ? "Reason (shown to the owner if you're not interested)" : "Reason (shown to the seller if rejected)"}
              </label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                placeholder="e.g. Photos are blurry, price looks unrealistic, missing damage photos..."
                className={`${inputClass} resize-none`}
              />
            </div>
            {listing.status !== "rejected" && (
              <button
                onClick={() => setStatus("rejected")}
                disabled={saving}
                className="w-full py-2.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-sm font-semibold disabled:opacity-50"
              >
                {scrap ? "Not interested" : "Reject"}
              </button>
            )}
            {listing.status === "active" && (
              <button
                onClick={() => setStatus("withdrawn")}
                disabled={saving}
                className="w-full py-2.5 rounded-xl border border-stone-300 text-stone-700 hover:bg-stone-50 text-sm font-semibold disabled:opacity-50"
              >
                Take down
              </button>
            )}
            <button onClick={deleteListing} className="w-full py-2.5 lg:py-2 text-xs text-stone-400 hover:text-red-600">
              Delete permanently
            </button>
          </div>

          {!scrap && (
            <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 shadow-sm space-y-3">
              <h2 className="font-semibold text-stone-900 text-sm uppercase tracking-wider">Facebook</h2>
              {fbPosts.length === 0 ? (
                <p className="text-xs text-stone-500">Not posted to the NamBuyer Facebook Page yet.</p>
              ) : (
                <ul className="space-y-1 text-sm">
                  {fbPosts.map((p) => (
                    <li key={p.id} className="flex flex-wrap items-baseline gap-x-2">
                      <a
                        href={`https://www.facebook.com/${p.post_id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-brand-600 py-1 lg:py-0"
                      >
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
          )}

          <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 shadow-sm space-y-3">
            <h2 className="font-semibold text-stone-900 text-sm uppercase tracking-wider">Papers &amp; car check</h2>
            <p className="text-xs text-stone-500">Private: only admins and the seller can open these.</p>
            <p className="text-sm">
              Status: <span className="font-medium">{papersLabels[listing.papers_status]}</span>
            </p>

            <div>
              <p className="text-xs font-semibold text-stone-700 mb-1.5">Registration certificate</p>
              {registrationDocs.length ? (
                <PrivateDocViewer docs={registrationDocs} />
              ) : (
                <p className="text-sm text-red-600">Not uploaded</p>
              )}
            </div>
            <div>
              <p className="text-xs font-semibold text-stone-700 mb-1.5">Car check photo (licence disc or VIN)</p>
              {carCheckDocs.length ? (
                <PrivateDocViewer docs={carCheckDocs} />
              ) : (
                <p className="text-sm text-red-600">Not uploaded</p>
              )}
            </div>

            <details className="text-xs text-stone-600 bg-stone-50 rounded-xl p-3">
              <summary className="font-semibold text-stone-700 cursor-pointer">What to check</summary>
              <ol className="list-decimal pl-4 mt-2 space-y-1">
                <li>
                  It&apos;s the <strong>Registration Certificate</strong> (shows the owner&apos;s name and ID number), not the
                  licence disc.
                </li>
                <li>The owner&apos;s name matches the seller ({listing.seller?.full_name || "—"}).</li>
                <li>
                  The <strong>VIN on the papers</strong> is the same as the VIN on the licence disc or car photo. If the
                  car check photo shows the licence disc, the registration number should match too.
                </li>
                <li>Make, model and year on the papers match the listing and the car in the photos.</li>
                <li>The vehicle status on the papers (used, built-up, etc.) matches what the seller chose.</li>
              </ol>
              <p className="mt-2 text-stone-500">
                Tip: on a Mercedes, characters 4 to 6 of the VIN are the model series, so a C-Class VIN with 204 there
                (e.g. WDD<strong>204</strong>…) is a W204 and 205 is a W205. If the papers and the car don&apos;t agree,
                mark them Not valid.
              </p>
            </details>

            {papers.length > 0 && (
              <div className="flex gap-2">
                {listing.papers_status !== "verified" && (
                  <button
                    onClick={() => setPapersStatus("verified")}
                    disabled={saving}
                    className="flex-1 py-2.5 lg:py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm lg:text-xs font-semibold disabled:opacity-50"
                  >
                    Papers OK
                  </button>
                )}
                {listing.papers_status !== "rejected" && (
                  <button
                    onClick={() => setPapersStatus("rejected")}
                    disabled={saving}
                    className="flex-1 py-2.5 lg:py-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-sm lg:text-xs font-semibold disabled:opacity-50"
                  >
                    Not valid
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 shadow-sm text-sm space-y-3">
            <h2 className="font-semibold text-stone-900 text-sm uppercase tracking-wider">Seller</h2>
            <Field
              label="Verification"
              value={
                listing.seller?.verification_status === "verified"
                  ? "Verified seller"
                  : listing.seller?.verification_status === "pending"
                    ? "ID waiting for check"
                    : "Not verified"
              }
            />
            <Field label="Name" value={listing.seller?.full_name || "—"} />
            <div>
              <p className="text-stone-400 text-xs">Phone</p>
              {sellerPhone ? (
                <a href={`tel:${sellerPhone}`} className="font-medium text-brand-600">
                  {sellerPhone}
                </a>
              ) : (
                <p className="text-stone-900">—</p>
              )}
            </div>
            <Field label="Town" value={listing.seller?.location || "—"} />
            <Field label="Member since" value={listing.seller ? formatDateTime(listing.seller.created_at) : "—"} />
            <Field label="Total listings" value={sellerListingCount} />
          </div>
        </div>
      </div>

      {lightbox && (
        <div
          className="fixed inset-0 z-50 h-[100dvh] bg-black/90 flex items-center justify-center p-4 overscroll-contain"
          onClick={() => setLightbox(null)}
        >
          <button
            type="button"
            aria-label="Close photo"
            className="absolute top-3 right-3 w-10 h-10 flex items-center justify-center rounded-full bg-white/10 text-white text-2xl leading-none hover:bg-white/20"
          >
            &times;
          </button>
          <img src={lightbox} alt="" className="max-w-full max-h-full object-contain" />
        </div>
      )}
    </div>
  );
}
