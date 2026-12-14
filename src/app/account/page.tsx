"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RequireLogin from "@/components/RequireLogin";
import StatusBadge, { BidStatusBadge } from "@/components/StatusBadge";
import { EmailToggle, SavedSearches, VerifyId } from "@/components/AccountExtras";
import { createClient } from "@/lib/supabase-client";
import { errorMessage, formatCurrency, formatDate, listingTitle, namibianTowns, statusLabels } from "@/lib/utils";
import { Bid, Listing, ListingPhoto, ListingWithPhotos, PartsListingFull, Profile } from "@/types";
import { partsStatusColors, partsStatusLabels, partsTitle } from "@/lib/parts";

type BidWithListing = Bid & {
  listing: (Pick<Listing, "id" | "year" | "make" | "model" | "status" | "asking_price"> & {
    listing_photos: Pick<ListingPhoto, "photo_url" | "position">[];
  }) | null;
};

const inputClass =
  "w-full bg-white border border-stone-300 rounded px-3 py-2.5 text-stone-900 placeholder-stone-400 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-sm";

function coverPhoto(photos: Pick<ListingPhoto, "photo_url" | "position">[] | undefined) {
  return [...(photos || [])].sort((a, b) => a.position - b.position)[0]?.photo_url;
}

function MyListings({ user }: { user: User }) {
  const [listings, setListings] = useState<ListingWithPhotos[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    createClient()
      .from("listings")
      .select("*, listing_photos(*)")
      .eq("seller_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        setListings((data as ListingWithPhotos[]) || []);
        setLoading(false);
      });
  }, [user.id]);

  if (loading) return <p className="text-stone-400 text-sm">Loading...</p>;

  if (listings.length === 0) {
    return (
      <div className="text-center py-16 border border-dashed border-stone-200 rounded-xl bg-white">
        <p className="text-stone-500 mb-3">You haven&apos;t listed a car yet.</p>
        <Link href="/sell" className="inline-block bg-brand-600 text-white px-5 py-2.5 rounded-lg text-sm font-semibold">
          List a car
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {listings.map((l) => (
        <Link
          key={l.id}
          href={`/cars/${l.id}`}
          className="flex gap-3 sm:gap-4 bg-white border border-stone-200 rounded-xl p-3 hover:border-stone-300 transition-colors"
        >
          <div className="w-24 h-[72px] sm:w-28 sm:h-20 shrink-0 rounded-lg overflow-hidden bg-stone-100">
            {coverPhoto(l.listing_photos) && <img src={coverPhoto(l.listing_photos)} alt="" className="w-full h-full object-cover" />}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-col items-start gap-1 sm:flex-row sm:justify-between sm:gap-2">
              <p className="font-bold text-stone-900 truncate max-w-full sm:min-w-0">{listingTitle(l)}</p>
              <StatusBadge status={l.status} />
            </div>
            <p className="text-sm text-stone-900 font-semibold mt-0.5">{formatCurrency(l.asking_price)}</p>
            <p className="text-xs text-stone-500 mt-1">
              {l.bid_count} {l.sale_type === "auction" ? "bid" : "offer"}
              {l.bid_count === 1 ? "" : "s"}
              {l.highest_bid ? ` · best ${formatCurrency(l.highest_bid)}` : ""} · listed {formatDate(l.created_at)}
            </p>
            {l.status === "rejected" && l.rejection_reason && (
              <p className="text-xs text-red-600 mt-1">Reason: {l.rejection_reason}</p>
            )}
            {l.vehicle_status === "end_of_life" && (
              <p className="text-xs text-stone-600 mt-1">
                Scrap car · not public ·{" "}
                {l.status === "pending" ? "our team will contact you" : l.status === "sold" ? "deal done" : statusLabels[l.status].toLowerCase()}
              </p>
            )}
            {l.vehicle_status !== "end_of_life" && ["pending", "active", "rejected"].includes(l.status) && (l.papers_status === "none" || l.papers_status === "rejected") && (
              <p className="text-xs text-amber-700 mt-1">Registration papers needed. Open the listing to upload them.</p>
            )}
            {l.papers_status === "verified" && <p className="text-xs text-brand-700 mt-1">Papers checked</p>}
          </div>
        </Link>
      ))}
    </div>
  );
}

function MyParts({ user }: { user: User }) {
  const [rows, setRows] = useState<PartsListingFull[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    createClient()
      .from("parts_listings")
      .select("*, parts_items(*), parts_photos(*)")
      .eq("seller_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        setRows((data as PartsListingFull[]) || []);
        setLoading(false);
      });
  }, [user.id]);

  if (loading) return <p className="text-stone-400 text-sm">Loading...</p>;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-stone-500">Cars you&apos;re stripping and single parts you&apos;re selling.</p>
        <Link href="/parts/new" className="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold">
          List parts
        </Link>
      </div>
      {rows.length === 0 ? (
        <div className="text-center py-12 border border-dashed border-stone-200 rounded-xl bg-white">
          <p className="text-stone-500">You haven&apos;t listed any parts yet.</p>
        </div>
      ) : (
        rows.map((l) => {
          const items = [...l.parts_items].sort((a, b) => a.position - b.position);
          const cover = [...l.parts_photos].sort((a, b) => a.position - b.position)[0]?.photo_url;
          return (
            <Link
              key={l.id}
              href={`/parts/${l.id}`}
              className="flex gap-3 sm:gap-4 bg-white border border-stone-200 rounded-xl p-3 hover:border-stone-300 transition-colors"
            >
              <div className="w-24 h-[72px] sm:w-28 sm:h-20 shrink-0 rounded-lg overflow-hidden bg-stone-100">
                {cover && <img src={cover} alt="" className="w-full h-full object-cover" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-col items-start gap-1 sm:flex-row sm:justify-between sm:gap-2">
                  <p className="font-bold text-stone-900 truncate max-w-full sm:min-w-0">{partsTitle(l, items)}</p>
                  <span className={`shrink-0 text-[11px] font-medium px-2 py-0.5 rounded ${partsStatusColors[l.status]}`}>
                    {partsStatusLabels[l.status]}
                  </span>
                </div>
                <p className="text-xs text-stone-500 mt-1">
                  {l.kind === "stripping" ? `Stripping car · ${items.filter((i) => i.available).length} parts available` : "Single part"} · listed{" "}
                  {formatDate(l.created_at)}
                </p>
                {l.reminded_at && l.status === "active" && (
                  <p className="text-xs text-amber-700 mt-1">Please confirm it&apos;s still available, or we hide it.</p>
                )}
                {l.status === "expired" && <p className="text-xs text-amber-700 mt-1">Hidden. Open it and tap &quot;Still available&quot;.</p>}
                {(l.status === "rejected" || l.status === "removed") && l.rejection_reason && (
                  <p className="text-xs text-red-600 mt-1">Reason: {l.rejection_reason}</p>
                )}
              </div>
            </Link>
          );
        })
      )}
    </div>
  );
}

function MyOffers({ user }: { user: User }) {
  const [bids, setBids] = useState<BidWithListing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    createClient()
      .from("bids")
      .select("*, listing:listings(id, year, make, model, status, asking_price, listing_photos(photo_url, position))")
      .eq("bidder_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        setBids((data as BidWithListing[]) || []);
        setLoading(false);
      });
  }, [user.id]);

  if (loading) return <p className="text-stone-400 text-sm">Loading...</p>;

  if (bids.length === 0) {
    return (
      <div className="text-center py-16 border border-dashed border-stone-200 rounded-xl bg-white">
        <p className="text-stone-500 mb-3">You haven&apos;t made any offers yet.</p>
        <Link href="/cars" className="inline-block bg-brand-600 text-white px-5 py-2.5 rounded-lg text-sm font-semibold">
          Browse cars
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {bids.map((b) =>
        b.listing ? (
          <Link
            key={b.id}
            href={`/cars/${b.listing.id}`}
            className="flex gap-3 sm:gap-4 bg-white border border-stone-200 rounded-xl p-3 hover:border-stone-300 transition-colors"
          >
            <div className="w-24 h-[72px] sm:w-28 sm:h-20 shrink-0 rounded-lg overflow-hidden bg-stone-100">
              {coverPhoto(b.listing.listing_photos) && (
                <img src={coverPhoto(b.listing.listing_photos)} alt="" className="w-full h-full object-cover" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-col items-start gap-1 sm:flex-row sm:justify-between sm:gap-2">
                <p className="font-bold text-stone-900 truncate max-w-full sm:min-w-0">{listingTitle(b.listing)}</p>
                <BidStatusBadge status={b.status} />
              </div>
              <p className="text-sm mt-0.5">
                <span className="font-semibold text-stone-900">Your offer {formatCurrency(b.amount)}</span>
                <span className="text-stone-400"> · asking {formatCurrency(b.listing.asking_price)}</span>
              </p>
              <p className="text-xs text-stone-500 mt-1">{formatDate(b.created_at)}</p>
              {b.status === "accepted" && (
                <p className="text-xs text-brand-700 font-medium mt-1">Accepted! Check your messages to arrange the handover.</p>
              )}
            </div>
          </Link>
        ) : null
      )}
    </div>
  );
}

function ProfileForm({ user, profile }: { user: User; profile: Profile | null }) {
  const [fullName, setFullName] = useState(profile?.full_name || "");
  const [location, setLocation] = useState(profile?.location || "");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    createClient()
      .from("profile_contacts")
      .select("phone")
      .eq("user_id", user.id)
      .single()
      .then(({ data }) => setPhone(data?.phone || ""));
  }, [user.id]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    const supabase = createClient();
    const [{ error: e1 }, { error: e2 }] = await Promise.all([
      supabase.from("profiles").update({ full_name: fullName, location }).eq("id", user.id),
      supabase.from("profile_contacts").update({ phone }).eq("user_id", user.id),
    ]);
    setMessage(e1 || e2 ? errorMessage(e1 || e2) : "Saved.");
    setSaving(false);
  };

  return (
    <form onSubmit={save} className="bg-white border border-stone-200 rounded-xl p-5 space-y-4 max-w-lg">
      <div>
        <label className="block text-sm font-medium text-stone-700 mb-1">Full name</label>
        <input autoComplete="name" autoCapitalize="words" value={fullName} onChange={(e) => setFullName(e.target.value)} required className={inputClass} />
      </div>
      <div>
        <label className="block text-sm font-medium text-stone-700 mb-1">Town</label>
        <select value={location} onChange={(e) => setLocation(e.target.value)} className={inputClass}>
          <option value="">Select</option>
          {namibianTowns.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium text-stone-700 mb-1">Phone (private)</label>
        <input
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className={inputClass}
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-stone-700 mb-1">Email</label>
        <input value={user.email || ""} disabled className={`${inputClass} bg-stone-50 text-stone-500`} />
      </div>
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded bg-brand-600 hover:bg-brand-700 text-white font-medium text-sm disabled:bg-stone-300"
        >
          {saving ? "Saving..." : "Save"}
        </button>
        {message && <span className="text-sm text-stone-600">{message}</span>}
      </div>
    </form>
  );
}

const tabs = [
  { key: "listings", label: "My listings" },
  { key: "parts", label: "My parts" },
  { key: "offers", label: "My offers" },
  { key: "searches", label: "Saved searches" },
  { key: "profile", label: "Profile" },
] as const;

type TabKey = (typeof tabs)[number]["key"];

function AccountContent({ user, profile }: { user: User; profile: Profile | null }) {
  const searchParams = useSearchParams();
  const initialTab = tabs.find((t) => t.key === searchParams.get("tab"))?.key;
  const [tab, setTab] = useState<TabKey>(initialTab || "listings");
  const justListed = searchParams.get("listed") === "1";
  const justScrapped = searchParams.get("listed") === "scrap";

  return (
    <>
      <div className="flex items-end justify-between flex-wrap gap-3 mb-5 sm:mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-stone-900 tracking-tight">
            Hi{profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}
          </h1>
          <p className="text-stone-500 text-sm mt-1">Manage your cars, offers and details.</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <Link href="/messages" className="flex-1 sm:flex-none text-center px-4 py-2.5 rounded-lg border border-stone-300 bg-white text-sm font-medium hover:bg-stone-50">
            Messages
          </Link>
          <Link href="/account/saved" className="flex-1 sm:flex-none text-center px-4 py-2.5 rounded-lg border border-stone-300 bg-white text-sm font-medium hover:bg-stone-50">
            Saved cars
          </Link>
          <Link href="/sell" className="flex-1 sm:flex-none text-center px-4 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold">
            List a car
          </Link>
        </div>
      </div>

      {justScrapped && (
        <div className="mb-6 bg-brand-50 border border-brand-200 text-brand-800 px-4 py-3 rounded-lg text-sm">
          Thank you! Your scrap car was sent to the NamBuyer team. We will contact you on your phone number, usually within
          1–2 working days.
        </div>
      )}

      {justListed && (
        <div className="mb-6 bg-brand-50 border border-brand-200 text-brand-800 px-4 py-3 rounded-lg text-sm">
          Your car was submitted! Our team will review it shortly — usually within 24 hours. You&apos;ll see it go live here.
        </div>
      )}

      <div className="flex gap-1 border-b border-stone-200 mb-5 sm:mb-6 overflow-x-auto whitespace-nowrap -mx-4 px-4 sm:mx-0 sm:px-0">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`shrink-0 px-3 sm:px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
              tab === t.key ? "border-brand-600 text-brand-600" : "border-transparent text-stone-500 hover:text-stone-900"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "listings" && <MyListings user={user} />}
      {tab === "parts" && <MyParts user={user} />}
      {tab === "offers" && <MyOffers user={user} />}
      {tab === "searches" && <SavedSearches user={user} />}
      {tab === "profile" && (
        <div className="space-y-4">
          <ProfileForm user={user} profile={profile} />
          <EmailToggle user={user} profile={profile} />
          <VerifyId user={user} profile={profile} />
        </div>
      )}
    </>
  );
}

export default function AccountPage() {
  return (
    <div className="min-h-screen bg-stone-50">
      <Navbar />
      <main className="pt-24 sm:pt-28 pb-14 sm:pb-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <RequireLogin>
            {(user, profile) => (
              <Suspense>
                <AccountContent user={user} profile={profile} />
              </Suspense>
            )}
          </RequireLogin>
        </div>
      </main>
      <Footer />
    </div>
  );
}
