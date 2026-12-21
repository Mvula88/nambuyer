"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Check, ChevronLeft, ChevronRight, MessageCircle, Phone, ShieldAlert, Wrench } from "lucide-react";
import PhotoViewer, { arrowButtonClass, useSwipe } from "@/components/PhotoViewer";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PhotoUploader from "@/components/PhotoUploader";
import SortablePhotoGrid from "@/components/SortablePhotoGrid";
import DocPicker from "@/components/DocPicker";
import { CarCheckHelp } from "@/components/CarDocumentsHelp";
import { createClient } from "@/lib/supabase-client";
import { useAuth } from "@/lib/useAuth";
import { errorMessage, formatCurrency, formatDate } from "@/lib/utils";
import { uploadListingPhotos } from "@/lib/listingPhotos";
import { uploadPrivateDoc } from "@/lib/privateDocs";
import {
  intlPhone,
  makeModel,
  partConditionLabels,
  partsStatusColors,
  partsStatusLabels,
  partsTitle,
  PARTS_SAFETY_NOTE,
  whatsappLink,
  yearRange,
} from "@/lib/parts";
import { PartsItem, PartsListingFull } from "@/types";

type Row = PartsListingFull & { seller: { full_name: string } | null };

function daysAgo(date: string): string {
  const d = Math.floor((Date.now() - new Date(date).getTime()) / 86400000);
  return d <= 0 ? "today" : d === 1 ? "yesterday" : `${d} days ago`;
}

function PartsDetail() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const { user, profile } = useAuth();
  const [listing, setListing] = useState<Row | null>(null);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [hasCheck, setHasCheck] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [newPhotos, setNewPhotos] = useState<File[]>([]);
  const [newCheck, setNewCheck] = useState<File[]>([]);
  const [priceDraft, setPriceDraft] = useState<Record<string, string>>({});

  // Bumped by every load and every photo reorder, so a slow older load can't undo a newer change
  const loadSeq = useRef(0);

  const load = useCallback(async () => {
    const seq = ++loadSeq.current;
    const supabase = createClient();
    const { data } = await supabase
      .from("parts_listings")
      .select("*, parts_items(*), parts_photos(*), seller:profiles!parts_listings_seller_id_fkey(full_name)")
      .eq("id", id)
      .maybeSingle();
    if (seq !== loadSeq.current) return;
    setListing(data as Row | null);
    setLoading(false);
  }, [id]);

  useEffect(() => {
    // Async fetch: state is set after the request resolves
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const isSeller = !!user && listing?.seller_id === user.id;
  const photoCount = listing?.parts_photos.length ?? 0;
  const prevPhoto = () => photoCount && setActive((i) => (i - 1 + photoCount) % photoCount);
  const nextPhoto = () => photoCount && setActive((i) => (i + 1) % photoCount);
  const mainSwipe = useSwipe(prevPhoto, nextPhoto);
  // Keep the chosen thumbnail in view by scrolling the strip sideways (never the page)
  const thumbs = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = thumbs.current;
    const el = row?.children[active] as HTMLElement | undefined;
    if (row && el) row.scrollTo({ left: el.offsetLeft - (row.clientWidth - el.clientWidth) / 2, behavior: "smooth" });
  }, [active]);

  // The seller sees a reminder if the car check photo never arrived
  useEffect(() => {
    if (!isSeller || listing?.kind !== "stripping") return;
    createClient()
      .from("private_documents")
      .select("id", { count: "exact", head: true })
      .eq("parts_listing_id", id)
      .then(({ count }) => setHasCheck((count || 0) > 0));
  }, [isSeller, listing?.kind, id]);

  if (loading) {
    return <div className="pt-32 pb-20 text-center text-stone-400">Loading...</div>;
  }
  if (!listing) {
    return (
      <div className="pt-32 pb-20 text-center px-4">
        <p className="text-stone-700 font-medium">This listing isn&apos;t available.</p>
        <Link href="/parts" className="inline-block mt-3 text-sm font-semibold text-brand-600">
          Search car parts →
        </Link>
      </div>
    );
  }

  const photos = [...listing.parts_photos].sort((a, b) => a.position - b.position);
  const items = [...listing.parts_items].sort((a, b) => a.position - b.position);
  const available = items.filter((i) => i.available);
  const gone = items.filter((i) => !i.available);
  const stripping = listing.kind === "stripping";
  const title = partsTitle(listing, items);
  const live = listing.status === "active";
  const canManage = isSeller && ["pending", "active", "expired"].includes(listing.status);
  const waText = stripping
    ? `Hi, I saw your ${title} on NamBuyer Parts. Do you still have the `
    : `Hi, I saw your ${title} on NamBuyer Parts. Is it still available?`;

  const run = async (fn: () => Promise<void>, done?: string) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await fn();
      await load();
      if (done) setNotice(done);
    } catch (err) {
      setError(errorMessage(err));
    }
    setBusy(false);
  };

  const toggleItem = (item: PartsItem) =>
    run(async () => {
      const { error } = await createClient().from("parts_items").update({ available: !item.available }).eq("id", item.id);
      if (error) throw error;
    });

  const savePrice = (item: PartsItem) => {
    const raw = priceDraft[item.id];
    if (raw === undefined) return;
    const price = raw.trim() === "" ? null : Math.max(0, Math.round(Number(raw)));
    if (price === item.price) return;
    run(async () => {
      const { error } = await createClient().from("parts_items").update({ price }).eq("id", item.id);
      if (error) throw error;
    }, "Price saved.");
  };

  const confirmStill = () =>
    run(async () => {
      const { error } = await createClient().rpc("confirm_parts_listing", { p_listing: listing.id });
      if (error) throw error;
    }, listing.status === "expired" ? "Thanks! Your listing is showing again." : "Thanks! We'll ask again in 30 days.");

  const close = () => {
    if (!window.confirm(stripping ? "Close this listing? Buyers will no longer see it." : "Mark this part as sold? Buyers will no longer see it.")) return;
    run(async () => {
      const { error } = await createClient().rpc("close_parts_listing", { p_listing: listing.id });
      if (error) throw error;
    }, "Your listing is closed.");
  };

  const addPhotos = () =>
    run(async () => {
      const supabase = createClient();
      const start = photos.reduce((m, p) => Math.max(m, p.position + 1), 0);
      const failed = await uploadListingPhotos(supabase, user!.id, listing.id, newPhotos, start, "parts_photos");
      setNewPhotos([]);
      if (failed) throw new Error(`${failed} photo${failed === 1 ? "" : "s"} could not be uploaded. Please try again.`);
    }, "Photos added.");

  // Shows the new order straight away, then saves it. The first photo is the cover.
  const reorderPhotos = async (ids: string[]) => {
    const byId = new Map(listing.parts_photos.map((p) => [p.id, p]));
    loadSeq.current++;
    setListing({ ...listing, parts_photos: ids.map((pid, i) => ({ ...byId.get(pid)!, position: i })) });
    setActive(0);
    setError("");
    setNotice("");
    const { error } = await createClient().rpc("reorder_parts_photos", { p_listing: listing.id, p_photo_ids: ids });
    if (error) {
      setError(errorMessage(error));
      await load();
    } else setNotice("Photo order saved.");
  };

  const removePhoto = (photoId: string) => {
    const photo = photos.find((p) => p.id === photoId);
    if (!photo || !window.confirm("Remove this photo from your listing?")) return;
    run(async () => {
      const supabase = createClient();
      const { error } = await supabase.from("parts_photos").delete().eq("id", photo.id);
      if (error) throw error;
      await supabase.storage.from("car-photos").remove([photo.photo_path]);
      setActive(0);
    }, "Photo removed.");
  };

  const addCheck = () =>
    run(async () => {
      const supabase = createClient();
      for (const f of newCheck) await uploadPrivateDoc(supabase, user!.id, f, "vehicle_id", null, listing.id);
      setNewCheck([]);
      setHasCheck(true);
    }, "Car check photo sent. Thank you!");

  return (
    <main className="pt-24 sm:pt-28 pb-14 sm:pb-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link href="/parts" className="text-sm text-stone-500 hover:text-stone-900">
          ← Car parts
        </Link>

        {searchParams.get("new") === "1" && isSeller && (
          <div className="mt-4 bg-brand-50 border border-brand-200 text-brand-800 px-4 py-3 rounded-lg text-sm">
            {stripping
              ? "Thank you! Your stripping car was sent for approval. We'll let you know when it's live, usually within 24 hours."
              : "Your part is live! Buyers can now find it on the Parts page."}
          </div>
        )}
        {(searchParams.get("photos") === "failed" || searchParams.get("check") === "failed") && isSeller && (
          <div className="mt-4 bg-white border border-stone-200 border-l-4 border-l-amber-500 text-stone-800 px-4 py-3 rounded-lg text-sm">
            Some {searchParams.get("photos") === "failed" ? "photos" : "files"} didn&apos;t upload. Please add them again below.
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 lg:grid-cols-5 gap-6 lg:gap-8">
          <div className="lg:col-span-3 space-y-3">
            <div className="relative aspect-[4/3] bg-stone-100 rounded-xl overflow-hidden" {...mainSwipe}>
              {photos[active] ? (
                <button type="button" onClick={() => setViewerOpen(true)} aria-label="Open photos full screen" className="block w-full h-full cursor-zoom-in">
                  <img src={photos[active].photo_url} alt={title} className="w-full h-full object-contain" draggable={false} />
                </button>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-stone-300 text-sm">No photo</div>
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
                    {active + 1} / {photos.length}
                  </span>
                </>
              )}
            </div>
            {viewerOpen && photos.length > 0 && (
              <PhotoViewer
                photos={photos.map((p) => p.photo_url)}
                index={active}
                onIndexChange={setActive}
                onClose={() => setViewerOpen(false)}
                alt={title}
              />
            )}
            {photos.length > 1 && (
              <div ref={thumbs} className="relative flex gap-2 overflow-x-auto pb-1">
                {photos.map((p, i) => (
                  <button
                    key={p.id}
                    onClick={() => setActive(i)}
                    className={`shrink-0 w-20 h-16 rounded-lg overflow-hidden border-2 ${i === active ? "border-brand-600" : "border-transparent"}`}
                    aria-label={`Photo ${i + 1}`}
                  >
                    <img src={p.photo_url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
            {listing.description && (
              <div className="bg-white border border-stone-200 rounded-xl p-4">
                <p className="text-sm font-semibold text-stone-900 mb-1">Description</p>
                <p className="text-sm text-stone-700 whitespace-pre-line">{listing.description}</p>
              </div>
            )}
          </div>

          <div className="lg:col-span-2 space-y-4">
            <div>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {stripping ? (
                  <span className="bg-stone-900 text-lime-300 text-[11px] font-semibold px-2 py-0.5 rounded inline-flex items-center gap-1">
                    <Wrench className="w-3 h-3" />
                    Stripping for parts
                  </span>
                ) : (
                  <span className="bg-stone-100 text-stone-800 text-[11px] font-semibold px-2 py-0.5 rounded">Single part</span>
                )}
                {(isSeller || profile?.is_admin) && (
                  <span className={`text-[11px] font-medium px-2 py-0.5 rounded ${partsStatusColors[listing.status]}`}>
                    {partsStatusLabels[listing.status]}
                  </span>
                )}
              </div>
              <h1 className="text-[22px] md:text-[28px] font-bold text-stone-900">{title}</h1>
              <p className="text-sm text-stone-500 mt-1">
                {stripping
                  ? [listing.engine, listing.transmission, listing.location].filter(Boolean).join(" · ")
                  : [
                      listing.part_condition ? partConditionLabels[listing.part_condition] : null,
                      `Fits ${makeModel(listing)}${yearRange(listing) ? ` ${yearRange(listing)}` : ""}`,
                      listing.location,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
              </p>
              {!stripping && (
                <p className="mt-3 font-display text-2xl font-bold text-stone-900">
                  {items[0]?.price != null ? formatCurrency(items[0].price) : <span className="text-lg">Ask for a quote</span>}
                </p>
              )}
              <p className="text-xs text-stone-500 mt-2">
                Listed {formatDate(listing.created_at)}
                {listing.seller?.full_name ? ` by ${listing.seller.full_name}` : ""} · seller confirmed {daysAgo(listing.checked_at)}
              </p>
            </div>

            {live && !isSeller && (
              <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={whatsappLink(listing.contact_phone, waText)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1ebe5b] text-white font-semibold py-3 rounded-lg text-sm"
                  >
                    <MessageCircle className="w-4 h-4" />
                    WhatsApp
                  </a>
                  <a
                    href={`tel:+${intlPhone(listing.contact_phone)}`}
                    className="inline-flex items-center justify-center gap-2 border border-stone-300 hover:bg-stone-50 text-stone-900 font-semibold py-3 rounded-lg text-sm"
                  >
                    <Phone className="w-4 h-4" />
                    Call
                  </a>
                </div>
                <p className="text-xs text-stone-500 text-center">{listing.contact_phone}</p>
                <p className="flex items-start gap-2 text-xs text-stone-700 bg-stone-50 border border-stone-200 rounded-lg px-3 py-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 text-brand-700" />
                  <span>
                    {PARTS_SAFETY_NOTE} Check the part fits your car before you pay.{" "}
                    <Link href="/safety" className="underline">
                      Safety tips
                    </Link>
                  </span>
                </p>
              </div>
            )}

            {!live && !isSeller && !profile?.is_admin && (
              <div className="bg-stone-50 border border-stone-200 rounded-xl p-4 text-sm text-stone-600">
                This listing is no longer available.
              </div>
            )}

            {isSeller && (
              <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-3">
                <p className="text-sm font-semibold text-stone-900">Your listing</p>
                {listing.status === "pending" && <p className="text-sm text-stone-600">Waiting for approval. We check stripping cars within about 24 hours.</p>}
                {listing.status === "rejected" && (
                  <p className="text-sm text-red-700">Not approved.{listing.rejection_reason ? ` Reason: ${listing.rejection_reason}` : ""}</p>
                )}
                {listing.status === "removed" && (
                  <p className="text-sm text-red-700">Taken down by NamBuyer.{listing.rejection_reason ? ` Reason: ${listing.rejection_reason}` : ""}</p>
                )}
                {listing.status === "closed" && <p className="text-sm text-stone-600">Closed. Buyers can&apos;t see it any more.</p>}
                {listing.status === "expired" && (
                  <p className="text-sm text-amber-800">Hidden because we didn&apos;t hear back. Check the parts list, then tap below to show it again.</p>
                )}
                {listing.status === "active" && (
                  <p className="text-sm text-stone-600">
                    Live. {stripping ? "Tap a part below when it's gone, so buyers only contact you about parts you still have." : ""}
                  </p>
                )}
                {notice && <p className="text-sm text-brand-700">{notice}</p>}
                {error && <p className="text-sm text-red-600">{error}</p>}
                {canManage && (
                  <div className="flex flex-wrap gap-2">
                    {listing.status !== "pending" && (
                      <button onClick={confirmStill} disabled={busy} className="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold disabled:opacity-50">
                        {stripping ? "Still available" : "Still have it"}
                      </button>
                    )}
                    <button onClick={close} disabled={busy} className="px-4 py-2 rounded-lg border border-stone-300 text-stone-700 text-sm font-medium hover:bg-stone-50 disabled:opacity-50">
                      {stripping ? "Close listing" : "Mark as sold"}
                    </button>
                  </div>
                )}
              </div>
            )}

            {profile?.is_admin && (
              <Link href={`/admin/parts/${listing.id}`} className="block text-center text-sm font-semibold text-brand-600 border border-brand-200 rounded-lg py-2">
                Open in admin
              </Link>
            )}

            {stripping && (
              <div className="bg-white border border-stone-200 rounded-xl p-4">
                <p className="text-sm font-semibold text-stone-900">
                  Parts available <span className="text-stone-400 font-normal">({available.length})</span>
                </p>
                {canManage && <p className="text-xs text-stone-500 mt-0.5">Tap a part to mark it gone (or back). Empty price = ask for a quote.</p>}
                <ul className="mt-3 divide-y divide-stone-100">
                  {[...available, ...gone].map((item) => (
                    <li key={item.id} className="py-2 flex items-center gap-2">
                      {canManage ? (
                        <button
                          onClick={() => toggleItem(item)}
                          disabled={busy}
                          aria-pressed={item.available}
                          className="flex-1 min-w-0 flex items-center gap-2 text-left text-sm disabled:opacity-60"
                        >
                          <span className={`w-5 h-5 shrink-0 rounded border flex items-center justify-center ${item.available ? "bg-brand-600 border-brand-600" : "border-stone-300"}`}>
                            {item.available && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />}
                          </span>
                          <span className={item.available ? "text-stone-900" : "text-stone-400 line-through"}>{item.label}</span>
                          {!item.available && <span className="text-xs text-stone-400">gone</span>}
                        </button>
                      ) : (
                        <span className={`flex-1 min-w-0 flex items-center gap-2 text-sm ${item.available ? "text-stone-900" : "text-stone-400"}`}>
                          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${item.available ? "bg-brand-600" : "bg-stone-300"}`} />
                          <span className={item.available ? "" : "line-through"}>{item.label}</span>
                          {!item.available && <span className="text-xs">gone</span>}
                        </span>
                      )}
                      {canManage && item.available ? (
                        <div className="relative w-28 shrink-0">
                          <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-stone-400">N$</span>
                          <input
                            type="number"
                            inputMode="numeric"
                            min={0}
                            value={priceDraft[item.id] ?? (item.price != null ? String(item.price) : "")}
                            onChange={(e) => setPriceDraft((p) => ({ ...p, [item.id]: e.target.value }))}
                            onBlur={() => savePrice(item)}
                            placeholder="Quote"
                            className="w-full border border-stone-300 rounded pl-7 pr-2 py-1 text-sm"
                          />
                        </div>
                      ) : (
                        item.available && (
                          <span className="shrink-0 text-sm font-semibold text-stone-900">
                            {item.price != null ? formatCurrency(item.price) : <span className="text-xs font-normal text-stone-500">Ask for a quote</span>}
                          </span>
                        )
                      )}
                    </li>
                  ))}
                </ul>
                {live && !isSeller && (
                  <p className="text-xs text-stone-500 mt-3">Tell the seller which part you need when you WhatsApp or call.</p>
                )}
              </div>
            )}

            {canManage && stripping && !hasCheck && (
              <div className="bg-white border border-amber-300 rounded-xl p-4 space-y-3">
                <CarCheckHelp title="Car check photo" />
                <DocPicker files={newCheck} onChange={setNewCheck} max={2} photosOnly label="Add photo of licence disc or VIN" />
                {newCheck.length > 0 && (
                  <button onClick={addCheck} disabled={busy} className="w-full bg-brand-600 hover:bg-brand-700 text-white font-semibold py-2.5 rounded-lg text-sm disabled:opacity-50">
                    {busy ? "Sending..." : "Send car check photo"}
                  </button>
                )}
              </div>
            )}

            {canManage && photos.length > 1 && (
              <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-3">
                <div>
                  <p className="text-sm font-semibold text-stone-900">Your photos</p>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Drag to change the order (on a phone, press and hold first). Tap the ☆ star to make a photo the cover, or × to remove one. Changes save straight away.
                  </p>
                </div>
                <SortablePhotoGrid
                  photos={photos.map((p) => ({ id: p.id, src: p.photo_url }))}
                  onReorder={reorderPhotos}
                  onRemove={removePhoto}
                  disabled={busy}
                  className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-3 gap-2"
                />
              </div>
            )}

            {canManage && photos.length < 10 && (
              <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-3">
                <p className="text-sm font-semibold text-stone-900">Add photos</p>
                <PhotoUploader photos={newPhotos} onPhotosChange={setNewPhotos} minimum={0} max={10 - photos.length} />
                {newPhotos.length > 0 && (
                  <button onClick={addPhotos} disabled={busy} className="w-full bg-brand-600 hover:bg-brand-700 text-white font-semibold py-2.5 rounded-lg text-sm disabled:opacity-50">
                    {busy ? "Uploading..." : `Upload ${newPhotos.length} photo${newPhotos.length === 1 ? "" : "s"}`}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

export default function PartsDetailPage() {
  return (
    <div className="min-h-screen bg-stone-50">
      <Navbar />
      <Suspense>
        <PartsDetail />
      </Suspense>
      <Footer />
    </div>
  );
}
