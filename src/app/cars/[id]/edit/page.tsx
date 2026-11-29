"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RequireLogin from "@/components/RequireLogin";
import EditListingForm from "@/components/EditListingForm";
import { createClient } from "@/lib/supabase-client";
import { listingTitle } from "@/lib/utils";
import { Listing } from "@/types";

function EditFlow({ user, id }: { user: User; id: string }) {
  const router = useRouter();
  const [listing, setListing] = useState<Listing | null>(null);
  const [blocked, setBlocked] = useState("");

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const [{ data }, { count }] = await Promise.all([
        supabase.from("listings").select("*").eq("id", id).maybeSingle(),
        supabase
          .from("listing_requests")
          .select("id", { count: "exact", head: true })
          .eq("listing_id", id)
          .eq("status", "pending"),
      ]);
      const l = data as Listing | null;
      if (!l || l.seller_id !== user.id) setBlocked("You can only edit your own listings.");
      else if (!["active", "pending", "rejected"].includes(l.status) || l.vehicle_status === "end_of_life")
        setBlocked("This listing can no longer be edited.");
      else if (l.status === "active" && count)
        setBlocked("This listing already has a request waiting for our team. Cancel it on your listing page to send new changes.");
      setListing(l);
    };
    load();
  }, [id, user.id]);

  if (!listing && !blocked) return <p className="text-stone-400 text-center py-16">Loading...</p>;

  if (blocked || !listing) {
    return (
      <div className="bg-white border border-stone-200 rounded-lg p-6 text-sm text-stone-700">
        <p>{blocked}</p>
        <Link href={`/cars/${id}`} className="text-brand-600 font-medium mt-3 inline-block">
          Back to the listing
        </Link>
      </div>
    );
  }

  return (
    <>
      <p className="text-stone-500 text-sm mb-4">{listingTitle(listing)}</p>
      <EditListingForm listing={listing} onDone={(result) => router.push(`/cars/${id}?done=${result}`)} />
    </>
  );
}

export default function EditListingPage() {
  const id = useParams().id as string;
  return (
    <div className="min-h-screen bg-stone-50">
      <Navbar />
      <main className="pt-24 sm:pt-28 pb-14 sm:pb-20">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link href={`/cars/${id}`} className="text-sm text-brand-600 hover:text-brand-700 mb-3 inline-block py-1">
            &larr; Back to listing
          </Link>
          <h1 className="text-2xl md:text-3xl font-bold text-stone-900 tracking-tight mb-1">Edit listing</h1>
          <RequireLogin>{(user) => <EditFlow user={user} id={id} />}</RequireLogin>
        </div>
      </main>
      <Footer />
    </div>
  );
}
