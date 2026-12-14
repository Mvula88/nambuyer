"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeftRight, BadgeCheck, ChevronLeft, ChevronRight, Info } from "lucide-react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import StatusBadge, { BidStatusBadge } from "@/components/StatusBadge";
import OffersList, { BidWithBidder } from "@/components/OffersList";
import ShareButtons from "@/components/ShareButtons";
import ReportListingButton from "@/components/ReportListingButton";
import SafetyTips from "@/components/SafetyTips";
import PhotoViewer, { arrowButtonClass, useSwipe } from "@/components/PhotoViewer";
import PapersPanel from "@/components/PapersPanel";
import IdUpload, { needsId } from "@/components/IdUpload";
import PhotosPanel from "@/components/PhotosPanel";
import PromotePanel from "@/components/PromotePanel";
import RemoveListingRequest from "@/components/RemoveListingRequest";
import { createClient } from "@/lib/supabase-client";
import { useAuth } from "@/lib/useAuth";
import { authHref, useHasAccount } from "@/lib/accountMemory";
import {
  bodyTypeLabels,
  auctionEnded,
  damageTypeLabels,
  discountPercent,
  errorMessage,
  formatCurrency,
  formatDate,
  formatDateTime,
  hasProblemReport,
  isFeatured,
  isWriteoff,
  natisLabels,
  writeoffLabels,
  isUrgent,
  listingTitle,
  removalReasonLabels,
  timeLeft,
  vehicleStatusLabels,
  swapTopupLabels,
} from "@/lib/utils";
import { Bid, ListingRequest, ListingWithPhotos } from "@/types";

type ListingDetail = ListingWithPhotos & {
  seller: { full_name: string; location: string | null; created_at: string; verification_status: string } | null;
};

const inputClass =
  "w-full bg-white border border-stone-300 rounded px-3 py-2.5 text-stone-900 placeholder-stone-400 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-sm";

const doneMessages: Record<string, string> = {
  edit_sent: "Your changes were sent to our team. Buyers keep seeing the current listing until they are approved.",
  saved: "Your changes were saved. Our team will review your listing.",
  resubmitted: "Your changes were saved and sent back to our team for approval.",
};

function Spec({ label, value, danger }: { label: string; value: React.ReactNode; danger?: boolean }) {
  return (
    <div>
      <p className="text-stone-400 text-xs">{label}</p>
      <p className={`font-medium capitalize break-words ${danger ? "text-red-600" : "text-stone-900"}`}>{value}</p>
    </div>
  );
}

export default function ListingDetailPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const papersFailed = searchParams.get("papers") === "failed";
  const photosFailed = searchParams.get("photos") === "failed";
  const doneMessage = doneMessages[searchParams.get("done") || ""] || "";
  const id = params.id as string;
  const { user, profile } = useAuth();
  const hasAccount = useHasAccount();

  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [activePhoto, setActivePhoto] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);
  const photoCount = listing?.listing_photos.length ?? 0;
  const prevPhoto = () => photoCount && setActivePhoto((i) => (i - 1 + photoCount) % photoCount);
  const nextPhoto = () => photoCount && setActivePhoto((i) => (i + 1) % photoCount);
  const mainSwipe = useSwipe(prevPhoto, nextPhoto);
  const [myBids, setMyBids] = useState<Bid[]>([]);
  const [allBids, setAllBids] = useState<BidWithBidder[]>([]);
  const [chatLinks, setChatLinks] = useState<Record<string, string>>({});
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [request, setRequest] = useState<ListingRequest | null>(null);

  const isOwner = !!user && listing?.seller_id === user.id;
  // Making or accepting an offer needs an ID on file (checked by our team afterwards)
  const [idSent, setIdSent] = useState(false);
  const needId = !!profile && needsId(profile.verification_status) && !idSent;

  const fetchListing = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from("listings")
      .select("*, listing_photos(*), seller:profiles!listings_seller_id_fkey(full_name, location, created_at, verification_status)")
      .eq("id", id)
      .single();
    setListing((data as ListingDetail) || null);
    setLoading(false);
  }, [id]);

  const fetchBids = useCallback(async () => {
    if (!user || !listing) return;
    const supabase = createClient();
    if (listing.seller_id === user.id || profile?.is_admin) {
      const { data } = await supabase
        .from("bids")
        .select("*, bidder:profiles!bids_bidder_id_fkey(full_name, location, verification_status)")
        .eq("listing_id", id)
        .order("amount", { ascending: false });
      setAllBids((data as BidWithBidder[]) || []);

      const { data: convs } = await supabase.from("conversations").select("id, buyer_id").eq("listing_id", id);
      setChatLinks(Object.fromEntries((convs || []).map((c) => [c.buyer_id, c.id])));

      const { data: req } = await supabase
        .from("listing_requests")
        .select("*")
        .eq("listing_id", id)
        .eq("status", "pending")
        .maybeSingle();
      setRequest((req as ListingRequest) || null);
    }
    if (listing.seller_id !== user.id) {
      const { data } = await supabase
        .from("bids")
        .select("*")
        .eq("listing_id", id)
        .eq("bidder_id", user.id)
        .order("created_at", { ascending: false });
      setMyBids((data as Bid[]) || []);
    }
  }, [user, profile, listing, id]);

  useEffect(() => {
    // Async fetch: state is set after the request resolves
    // eslint-disable-next-line react-hooks/set-state-in-effect
fetchListing();
  }, [fetchListing]);

  useEffect(() => {
    // Async fetch: state is set after the request resolves
    // eslint-disable-next-line react-hooks/set-state-in-effect
fetchBids();
  }, [fetchBids]);

  const refresh = () => {
    fetchListing();
    fetchBids();
  };

  const requireLogin = () => {
    if (!user) {
      router.push(authHref(hasAccount, `/cars/${id}`));
      return false;
    }
    return true;
  };

  const placeBid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireLogin() || !listing) return;
    setBusy(true);
    setError("");
    setNotice("");
    const { error: insertError } = await createClient()
      .from("bids")
      .insert({ listing_id: id, bidder_id: user!.id, amount: Number(amount), message: note || null });
    if (insertError) {
      setError(errorMessage(insertError));
    } else {
      setAmount("");
      setNote("");
      setNotice(listing.sale_type === "auction" ? "Your bid has been placed." : "Your offer was sent to the seller.");
      refresh();
    }
    setBusy(false);
  };

  const withdraw = async (bidId: string) => {
    const { error: rpcError } = await createClient().rpc("withdraw_bid", { p_bid_id: bidId });
    if (rpcError) setError(errorMessage(rpcError));
    refresh();
  };

  // Opens the chat with the seller. `draft` pre-fills the message box (used for swap proposals).
  const messageSeller = async (draft?: string) => {
    if (!requireLogin()) return;
    setBusy(true);
    const { data, error: rpcError } = await createClient().rpc("start_conversation", { p_listing_id: id });
    if (rpcError) {
      setError(errorMessage(rpcError));
      setBusy(false);
      return;
    }
    router.push(`/messages/${data}${draft ? `?draft=${encodeURIComponent(draft)}` : ""}`);
  };

  const setStatus = async (status: "pending") => {
    if (!confirm("Are you sure you want to resubmit for approval?")) return;
    const { error: updateError } = await createClient().from("listings").update({ status }).eq("id", id);
    if (updateError) setError(errorMessage(updateError));
    refresh();
  };

  // Marks the car sold, recording whether it sold through NamBuyer (for the public Sold page)
  const [askSold, setAskSold] = useState(false);
  const markSold = async (throughNamBuyer: boolean) => {
    setBusy(true);
    setError("");
    const { error: rpcError } = await createClient().rpc("mark_listing_sold", {
      p_listing_id: id,
      p_through_nambuyer: throughNamBuyer,
    });
    setBusy(false);
    if (rpcError) {
      setError(errorMessage(rpcError));
      return;
    }
    setAskSold(false);
    setNotice(throughNamBuyer ? "Marked as sold. Thank you for selling on NamBuyer!" : "Marked as sold.");
    refresh();
  };

  const cancelRequest = async () => {
    if (!request || !confirm("Cancel this request?")) return;
    const { error: rpcError } = await createClient().rpc("cancel_listing_request", { p_request_id: request.id });
    if (rpcError) setError(errorMessage(rpcError));
    refresh();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <div className="pt-40 text-center text-stone-400">Loading...</div>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <div className="pt-40 pb-20 text-center">
          <p className="text-stone-500">This car isn&apos;t available.</p>
          <Link href="/cars" className="text-brand-600 font-medium text-sm mt-2 inline-block">
            Browse other cars
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const photos = [...listing.listing_photos].sort((a, b) => a.position - b.position);
  const discount = discountPercent(listing);
  const damaged = listing.vehicle_status === "accident_damaged";
  const problem = hasProblemReport(listing.vehicle_status);
  const isAuction = listing.sale_type === "auction";
  const ended = auctionEnded(listing);
  const open = listing.status === "active" && !ended;
  const minBid = isAuction ? Math.max(listing.asking_price, (listing.highest_bid || 0) + 500) : 1;

  return (
    <div className="min-h-screen bg-stone-50">
      <Navbar />

      <main className="pt-24 md:pt-28 pb-14 sm:pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link href="/cars" className="text-sm text-brand-600 hover:text-brand-700 mb-3 sm:mb-4 inline-block py-1">
            &larr; All cars
          </Link>

          {(isOwner || profile?.is_admin) && listing.status !== "active" && (
            <div className="mb-4 flex flex-wrap items-center gap-3 bg-white border border-stone-200 rounded-lg px-4 py-3 text-sm">
              <StatusBadge status={listing.status} />
              {listing.status === "pending" && <span className="text-stone-600">Our team is reviewing this listing. Only you can see it for now.</span>}
              {listing.status === "rejected" && (
                <span className="text-red-700">Not approved{listing.rejection_reason ? `: ${listing.rejection_reason}` : "."}</span>
              )}
              {profile?.is_admin && (
                <Link href={`/admin/listings/${listing.id}`} className="text-brand-600 font-medium ml-auto">
                  Review in admin
                </Link>
              )}
            </div>
          )}

          {isOwner && doneMessage && (
            <div className="mb-4 bg-brand-50 border border-brand-200 text-brand-800 rounded-lg px-4 py-3 text-sm">{doneMessage}</div>
          )}

          {isOwner && photosFailed && (
            <div className="mb-4 bg-white border border-stone-200 border-l-4 border-l-amber-500 text-stone-800 rounded-lg px-4 py-3 text-sm">
              Your car was submitted, but some photos did not upload. Please add them again under &quot;Your listing&quot;.
            </div>
          )}

          {isOwner && papersFailed && listing.papers_status !== "verified" && (
            <div className="mb-4 bg-white border border-stone-200 border-l-4 border-l-amber-500 text-stone-800 rounded-lg px-4 py-3 text-sm">
              Your car was submitted, but some of your papers did not upload. Please add them again under &quot;Your
              listing&quot;. Our team can only approve your car once they are in.
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
            {/* Left: photos + details. Below lg this wrapper dissolves so the price and actions
                can sit right under the photos instead of after all the details. */}
            <div className="contents lg:block lg:col-span-2 lg:space-y-6">
              <div className="order-1 bg-white rounded-xl border border-stone-200 overflow-hidden">
                <div className="relative aspect-[16/10] bg-stone-100" {...mainSwipe}>
                  {photos[activePhoto] ? (
                    <button type="button" onClick={() => setViewerOpen(true)} aria-label="Open photos full screen" className="block w-full h-full cursor-zoom-in">
                      <img src={photos[activePhoto].photo_url} alt={listingTitle(listing)} className="w-full h-full object-contain bg-stone-100" draggable={false} />
                    </button>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-stone-300">No photos</div>
                  )}
                  {listing.status === "sold" ? (
                    <div className="absolute top-3 left-3 sm:top-4 sm:left-4 bg-stone-900 text-white font-bold px-3 py-1 rounded">SOLD</div>
                  ) : (
                    <div className="absolute top-3 left-3 right-3 sm:top-4 sm:left-4 sm:right-4 flex flex-wrap gap-2">
                      {isFeatured(listing) && (
                        <span className="bg-brand-600 text-white text-xs font-semibold px-2.5 py-1 rounded">Featured</span>
                      )}
                      {isUrgent(listing) && (
                        <span className="bg-red-600 text-white text-xs font-semibold px-2.5 py-1 rounded">Urgent sale</span>
                      )}
                    </div>
                  )}
                  {photos.length > 1 && (
                    <>
                      <button type="button" onClick={prevPhoto} aria-label="Previous photo" className={`${arrowButtonClass} left-2 sm:left-3`}>
                        <ChevronLeft className="w-6 h-6" />
                      </button>
                      <button type="button" onClick={nextPhoto} aria-label="Next photo" className={`${arrowButtonClass} right-2 sm:right-3`}>
                        <ChevronRight className="w-6 h-6" />
                      </button>
                      <span className="absolute bottom-3 right-3 bg-black/55 text-white text-xs font-medium px-2 py-1 rounded">
                        {activePhoto + 1} / {photos.length}
                      </span>
                    </>
                  )}
                </div>
                {viewerOpen && photos.length > 0 && (
                  <PhotoViewer
                    photos={photos.map((p) => p.photo_url)}
                    index={activePhoto}
                    onIndexChange={setActivePhoto}
                    onClose={() => setViewerOpen(false)}
                    alt={listingTitle(listing)}
                  />
                )}
                {photos.length > 1 && (
                  <div className="flex gap-2 p-2 sm:p-3 overflow-x-auto">
                    {photos.map((p, i) => (
                      <button
                        key={p.id}
                        onClick={() => setActivePhoto(i)}
                        className={`shrink-0 w-20 h-16 rounded overflow-hidden border-2 ${i === activePhoto ? "border-brand-600" : "border-transparent"}`}
                      >
                        <img src={p.photo_url} alt="" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="order-3 bg-white rounded-xl border border-stone-200 p-4 sm:p-5">
                <h2 className="font-semibold text-stone-900 mb-4 text-sm uppercase tracking-wider">Vehicle details</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <Spec label="Make" value={listing.make} />
                  <Spec label="Model" value={listing.model} />
                  <Spec label="Year" value={listing.year} />
                  {listing.body_type && <Spec label="Body type" value={bodyTypeLabels[listing.body_type]} />}
                  <Spec label="Mileage" value={`${listing.mileage.toLocaleString()} km`} />
                  <Spec label="Color" value={listing.color} />
                  <Spec label="Transmission" value={listing.transmission} />
                  <Spec label="Fuel" value={listing.fuel_type} />
                  <Spec label="Condition" value={listing.condition} />
                  <Spec label="Condition" value={vehicleStatusLabels[listing.vehicle_status]} danger={problem} />
                  {listing.natis_status && (
                    <Spec
                      label="NaTIS status"
                      value={<span title={natisLabels[listing.natis_status].hint}>{natisLabels[listing.natis_status].label}</span>}
                      danger={listing.natis_status === "deregistered"}
                    />
                  )}
                  {listing.writeoff_status && (
                    <Spec
                      label="Insurance write-off"
                      value={
                        <span title={writeoffLabels[listing.writeoff_status].hint}>{writeoffLabels[listing.writeoff_status].label}</span>
                      }
                      danger={isWriteoff(listing)}
                    />
                  )}
                  <Spec label="Location" value={listing.location} />
                </div>

                {listing.natis_status === "deregistered" && (
                  <div className="mt-5 bg-white border border-stone-200 border-l-4 border-l-red-500 text-stone-800 rounded-lg px-4 py-3 text-sm">
                    <p className="font-semibold text-red-700">This car is deregistered on NaTIS</p>
                    <p className="mt-1">
                      It must be registered again before it can be driven on public roads. Ask the seller why it was
                      deregistered, and check with NaTIS what is needed (for example police clearance and a roadworthy
                      test) before you pay.
                    </p>
                  </div>
                )}

                {problem && (
                  <div className="mt-5 pt-5 border-t border-stone-100">
                    <p className="text-xs font-semibold text-red-600 uppercase tracking-wider mb-3">
                      {damaged ? "Damage report" : "Mechanical problem"}
                    </p>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      {damaged && (
                        <Spec label="Damage type" value={listing.damage_type ? damageTypeLabels[listing.damage_type] : "—"} danger />
                      )}
                      <Spec label="Drivable" value={listing.is_drivable ? "Yes" : "No"} danger={!listing.is_drivable} />
                    </div>
                    {listing.damage_description && (
                      <p className="text-sm text-stone-700 mt-3 whitespace-pre-line break-words">{listing.damage_description}</p>
                    )}
                  </div>
                )}

                {listing.known_issues && (
                  <div className="mt-5 pt-5 border-t border-stone-100">
                    <p className="text-stone-400 text-xs">Known issues</p>
                    <p className="text-sm text-stone-700 mt-1 whitespace-pre-line break-words">{listing.known_issues}</p>
                  </div>
                )}

                {listing.description && (
                  <div className="mt-5 pt-5 border-t border-stone-100">
                    <p className="text-stone-400 text-xs">From the seller</p>
                    <p className="text-sm text-stone-700 mt-1 whitespace-pre-line break-words">{listing.description}</p>
                  </div>
                )}
              </div>

              <div className="order-4">
                <SafetyTips compact />
              </div>

              <div className="order-5 flex gap-3 text-xs text-stone-500 bg-white border border-stone-200 rounded-xl p-4">
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-stone-400" />
                <p>
                  NamBuyer connects buyers and sellers. We do not own, inspect or guarantee this car. The details and photos
                  come from the seller. Before you pay, view the car, check that the registration papers match the seller
                  and the car, and confirm whether it is roadworthy.{" "}
                  <Link href="/terms" className="underline">
                    Terms of Use
                  </Link>
                </p>
              </div>
            </div>

            {/* Right: price + actions */}
            <div className="order-2 lg:order-none space-y-4">
              <div className="bg-white rounded-xl border border-stone-200 p-4 sm:p-5 lg:sticky lg:top-28">
                <h1 className="text-xl font-bold text-stone-900 break-words">{listingTitle(listing)}</h1>
                <p className="text-xs text-stone-500 mt-0.5">Listed {formatDate(listing.created_at)}</p>
                {listing.papers_status === "verified" && (
                  <p
                    className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 bg-brand-50 border border-brand-200 rounded-full px-2.5 py-1"
                    title="Our team checked the registration papers the seller uploaded. Always check the original papers in person."
                  >
                    <BadgeCheck className="w-3.5 h-3.5" />
                    Registration papers checked
                  </p>
                )}

                <div className="mt-4">
                  <p className="text-xs text-stone-400">{isAuction ? "Starting price" : "Asking price"}</p>
                  <p className="font-display text-[26px] md:text-3xl font-bold text-stone-900 break-words tabular-nums">{formatCurrency(listing.asking_price)}</p>
                  {discount && listing.market_value && (
                    <p className="text-sm mt-1">
                      <span className="text-stone-400 line-through mr-2">{formatCurrency(listing.market_value)}</span>
                      <span className="text-brand-700 font-semibold">{discount}% below market</span>
                    </p>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 text-sm bg-stone-50 rounded-lg p-3">
                  <div>
                    <p className="text-xs text-stone-400">{isAuction ? "Highest bid" : "Best offer"}</p>
                    <p className="font-bold text-stone-900">{listing.highest_bid ? formatCurrency(listing.highest_bid) : "None yet"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-stone-400">{isAuction ? "Bids" : "Offers"}</p>
                    <p className="font-bold text-stone-900">{listing.bid_count}</p>
                  </div>
                  {isAuction && listing.auction_ends_at && (
                    <div className="col-span-2">
                      <p className="text-xs text-stone-400">Auction ends</p>
                      <p className={`font-bold ${ended ? "text-red-600" : "text-stone-900"}`}>
                        {ended ? "Ended" : timeLeft(listing.auction_ends_at)} · {formatDateTime(listing.auction_ends_at)}
                      </p>
                    </div>
                  )}
                </div>

                {listing.open_to_swap && !isAuction && (
                  <div className="mt-4 rounded-lg border border-brand-200 bg-brand-50 p-3 text-sm">
                    <p className="flex items-center gap-2 font-semibold text-brand-800">
                      <ArrowLeftRight className="w-4 h-4" />
                      Open to swaps
                    </p>
                    {listing.swap_wants && (
                      <p className="mt-1 text-stone-700 break-words">
                        <span className="text-stone-500">Would swap for:</span> {listing.swap_wants}
                      </p>
                    )}
                    {listing.swap_topup && <p className="mt-0.5 text-stone-700">{swapTopupLabels[listing.swap_topup].buyer}</p>}
                    {!isOwner && open && (
                      <button
                        onClick={() =>
                          messageSeller(
                            `Hi, I'd like to swap for your ${listingTitle(listing)}. My car: (year, make, model, km, condition). Top-up: (how much, who pays).`
                          )
                        }
                        disabled={busy}
                        className="mt-3 w-full py-2.5 rounded-lg bg-white border border-brand-300 hover:bg-brand-100 text-brand-800 font-semibold text-sm"
                      >
                        Propose a swap
                      </button>
                    )}
                    <p className="mt-2 text-xs text-stone-500">
                      Before swapping, see the other car in person and check that its NaTIS papers match the owner.
                    </p>
                  </div>
                )}

                {error && <div className="mt-4 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-sm">{error}</div>}
                {notice && <div className="mt-4 bg-brand-50 border border-brand-200 text-brand-700 px-3 py-2 rounded text-sm">{notice}</div>}

                {/* Buyer actions */}
                {!user && open && (
                  <Link
                    href={authHref(hasAccount, `/cars/${id}`)}
                    className="mt-5 block w-full py-3 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm text-center"
                  >
                    {hasAccount ? "Log in" : "Sign up"} to {isAuction ? "bid" : "make an offer"}
                  </Link>
                )}

                {user && !isOwner && open && needId && (
                  <div className="mt-5 rounded-lg border border-stone-200 bg-stone-50 p-3 sm:p-4">
                    <IdUpload
                      userId={user.id}
                      title={`Upload your ID to ${isAuction ? "bid" : "make an offer"}`}
                      reason="To keep NamBuyer safe, everyone shows us their ID and a selfie once before making an offer. You can make your offer as soon as it's sent. Our team checks it afterwards."
                      rejected={profile?.verification_status === "rejected"}
                      onDone={() => {
                        setIdSent(true);
                        setNotice(`Thank you. You can now ${isAuction ? "place your bid" : "make your offer"}.`);
                      }}
                    />
                  </div>
                )}

                {user && !isOwner && open && !needId && (
                  <form onSubmit={placeBid} className="mt-5 space-y-3">
                    <label className="block text-sm font-medium text-stone-700">
                      {isAuction ? "Your bid" : "Make an offer"}
                    </label>
                    <div className="relative">
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                        <span className="text-stone-500 font-medium text-sm">N$</span>
                      </div>
                      <input
                        type="number"
                        required
                        min={minBid}
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder={isAuction ? `${minBid} or more` : `e.g. ${Math.round(listing.asking_price * 0.9)}`}
                        className={`${inputClass} pl-10`}
                      />
                    </div>
                    <textarea
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      rows={2}
                      placeholder="Optional note to the seller (e.g. cash buyer, can collect this week)"
                      className={`${inputClass} resize-none`}
                    />
                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full py-3 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm disabled:bg-stone-300"
                    >
                      {isAuction ? "Place bid" : "Send offer"}
                    </button>
                  </form>
                )}

                {!isOwner && (listing.status === "active" || listing.status === "sold") && (
                  <button
                    onClick={() => messageSeller()}
                    disabled={busy}
                    className="mt-3 w-full py-3 rounded-lg border border-stone-300 hover:bg-stone-50 text-stone-900 font-semibold text-sm"
                  >
                    Message seller
                  </button>
                )}

                {!isOwner && !open && listing.status === "active" && ended && (
                  <p className="mt-4 text-sm text-stone-500">This auction has ended. The seller is choosing a buyer.</p>
                )}

                {myBids.length > 0 && (
                  <div className="mt-5 pt-4 border-t border-stone-100">
                    <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-2">Your offers</p>
                    <div className="space-y-2">
                      {myBids.map((b) => (
                        <div key={b.id} className="flex items-center justify-between gap-2 text-sm">
                          <span className="font-semibold text-stone-900">{formatCurrency(b.amount)}</span>
                          <div className="flex items-center gap-2">
                            <BidStatusBadge status={b.status} />
                            {b.status === "pending" && (
                              <button onClick={() => withdraw(b.id)} className="text-xs text-stone-500 hover:text-red-600 px-1 py-1.5 -mx-1 -my-1.5">
                                Withdraw
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Seller actions */}
                {isOwner && (
                  <div className="mt-5 pt-4 border-t border-stone-100 space-y-2">
                    <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Your listing</p>
                    {(listing.status === "pending" || listing.status === "rejected") && (
                      <PhotosPanel
                        listingId={listing.id}
                        userId={user!.id}
                        existing={photos.length}
                        nextPosition={photos.length ? Math.max(...photos.map((p) => p.position)) + 1 : 0}
                        needed={listing.vehicle_status === "end_of_life" ? 1 : 3}
                        onChanged={refresh}
                      />
                    )}
                    <PapersPanel listingId={listing.id} userId={user!.id} status={listing.papers_status} onChanged={refresh} />
                    {request && (
                      <div className="bg-white border border-stone-200 border-l-4 border-l-brand-500 text-stone-800 rounded-lg px-3 py-2.5 text-sm space-y-1">
                        <p className="font-medium">
                          {request.kind === "edit" ? "Your changes are waiting for approval" : "Your removal request is waiting for approval"}
                        </p>
                        <p className="text-xs">
                          {request.kind === "edit"
                            ? "Buyers see the current listing until our team approves the changes."
                            : `Reason: ${request.reason ? removalReasonLabels[request.reason] : "—"}${request.details ? ` - ${request.details}` : ""}`}
                        </p>
                        <button onClick={cancelRequest} className="text-xs font-medium underline py-1">
                          Cancel request
                        </button>
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2 pt-1">
                      {listing.status === "active" && !askSold && (
                        <button onClick={() => setAskSold(true)} className="px-3 py-2 rounded border border-stone-300 text-sm hover:bg-stone-50">
                          Mark as sold
                        </button>
                      )}
                      {listing.status === "active" && askSold && (
                        <div className="w-full border border-stone-200 rounded-lg p-3 bg-stone-50 space-y-2">
                          <p className="text-sm font-medium text-stone-900">Congratulations! Did you sell it to a buyer from NamBuyer?</p>
                          <p className="text-xs text-stone-500">
                            For example someone who messaged you or made an offer here, even if you finished the deal by phone.
                          </p>
                          <div className="flex flex-wrap gap-2">
                            <button
                              onClick={() => markSold(true)}
                              disabled={busy}
                              className="px-3 py-2 rounded bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium disabled:opacity-50"
                            >
                              Yes, through NamBuyer
                            </button>
                            <button
                              onClick={() => markSold(false)}
                              disabled={busy}
                              className="px-3 py-2 rounded border border-stone-300 bg-white hover:bg-stone-100 text-sm disabled:opacity-50"
                            >
                              No, somewhere else
                            </button>
                            <button onClick={() => setAskSold(false)} className="px-3 py-2 rounded text-sm text-stone-600 hover:bg-stone-100">
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                      {listing.status === "rejected" && (
                        <button onClick={() => setStatus("pending")} className="px-3 py-2 rounded border border-stone-300 text-sm hover:bg-stone-50">
                          Resubmit
                        </button>
                      )}
                      {!request && listing.vehicle_status !== "end_of_life" && ["active", "pending", "rejected"].includes(listing.status) && (
                        <Link href={`/cars/${listing.id}/edit`} className="px-3 py-2 rounded border border-stone-300 text-sm hover:bg-stone-50">
                          Edit listing
                        </Link>
                      )}
                      {!request && ["active", "pending", "rejected"].includes(listing.status) && (
                        <RemoveListingRequest listingId={listing.id} live={listing.status === "active"} onSent={refresh} />
                      )}
                    </div>
                  </div>
                )}

                {listing.seller && (
                  <div className="mt-5 pt-4 border-t border-stone-100 text-sm">
                    <p className="text-xs text-stone-400">Seller</p>
                    <p className="font-medium text-stone-900 flex flex-wrap items-center gap-1.5 break-words">
                      {listing.seller.full_name || "NamBuyer member"}
                      {listing.seller.verification_status === "verified" && (
                        <span
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-700 bg-brand-50 border border-brand-200 rounded-full px-2 py-0.5"
                          title="NamBuyer checked this seller's ID and phone number"
                        >
                          <BadgeCheck className="w-3 h-3" />
                          Verified seller
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-stone-500">
                      {listing.seller.location ? `${listing.seller.location} · ` : ""}Member since {formatDate(listing.seller.created_at)}
                    </p>
                  </div>
                )}
              </div>

              {(listing.status === "active" || listing.status === "sold") && (
                <div className="bg-white rounded-xl border border-stone-200 p-4 sm:p-5 space-y-4">
                  <ShareButtons title={listingTitle(listing)} price={formatCurrency(listing.asking_price)} />
                  {!isOwner && (
                    <div className="pt-3 border-t border-stone-100">
                      <ReportListingButton listingId={listing.id} />
                    </div>
                  )}
                </div>
              )}

              {isOwner && listing.status === "active" && <PromotePanel listing={listing} />}

              {(isOwner || profile?.is_admin) && (
                <div className="bg-white rounded-xl border border-stone-200 p-4 sm:p-5">
                  <h2 className="font-semibold text-stone-900 mb-3 text-sm uppercase tracking-wider">
                    {isAuction ? "Bids" : "Offers"} received
                  </h2>
                  {isOwner && listing.status === "active" && needId && allBids.some((b) => b.status === "pending") && (
                    <div className="mb-4 rounded-lg bg-stone-50 border border-stone-200 border-l-4 border-l-amber-500 p-3 sm:p-4">
                      <IdUpload
                        userId={user!.id}
                        title="Upload your ID to accept an offer"
                        reason="To keep buyers safe, every seller shows us their ID and a selfie once before accepting an offer. You can accept as soon as it's sent. Our team checks it afterwards."
                        rejected={profile?.verification_status === "rejected"}
                        onDone={() => setIdSent(true)}
                      />
                    </div>
                  )}
                  <OffersList
                    bids={allBids}
                    canRespond={isOwner && listing.status === "active"}
                    canAccept={!needId}
                    onChanged={refresh}
                    chatLinks={chatLinks}
                  />
                </div>
              )}

            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
