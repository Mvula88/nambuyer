"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase-client";
import { formatCurrency, formatDate, listingTitle, statusLabels } from "@/lib/utils";
import { Listing, ListingStatus } from "@/types";
import StatusBadge from "@/components/StatusBadge";

type AdminListing = Listing & { seller: { full_name: string } | null };

function ListingsTable() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [listings, setListings] = useState<AdminListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") || "");

  useEffect(() => {
    const fetchListings = async () => {
      let query = createClient()
        .from("listings")
        .select("*, seller:profiles!listings_seller_id_fkey(full_name)")
        .order("created_at", { ascending: false });
      if (statusFilter) query = query.eq("status", statusFilter);
      const { data } = await query;
      setListings((data as AdminListing[]) || []);
      setLoading(false);
    };
    fetchListings();
  }, [statusFilter]);

  const term = search.toLowerCase();
  const filtered = listings.filter(
    (l) =>
      !term ||
      listingTitle(l).toLowerCase().includes(term) ||
      (l.seller?.full_name || "").toLowerCase().includes(term) ||
      l.location.toLowerCase().includes(term)
  );

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-[22px] md:text-[28px] font-bold text-stone-900">Listings</h1>
        <p className="text-stone-500 text-sm mt-1">Approve, reject and manage cars on the marketplace</p>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 p-3 sm:p-4 mb-4 sm:mb-6 flex flex-col sm:flex-row gap-3 shadow-sm">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by car, seller or town..."
          className="flex-1 bg-stone-50 border border-stone-200 rounded-xl px-4 py-2.5 text-sm text-stone-900 placeholder-stone-400 focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500/40 input-modern"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-stone-50 border border-stone-200 rounded-xl px-4 py-2.5 text-sm text-stone-900 focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500/40 input-modern"
        >
          <option value="">All statuses</option>
          {(Object.keys(statusLabels) as ListingStatus[]).map((s) => (
            <option key={s} value={s}>
              {statusLabels[s]}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-10 text-center text-stone-400">Loading listings...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-stone-400">No listings found.</div>
        ) : (
          <>
          {/* Phones: stacked cards instead of a 9-column table */}
          <ul className="md:hidden divide-y divide-stone-100">
            {filtered.map((l) => (
              <li key={l.id}>
                <Link href={`/admin/listings/${l.id}`} className="block p-4 hover:bg-stone-50">
                  <div className="flex items-start justify-between gap-3">
                    <p className="min-w-0 text-brand-600 font-medium text-sm break-words">
                      {listingTitle(l)}
                      {l.vehicle_status === "accident_damaged" && <span className="ml-2 text-[11px] text-red-600">damaged</span>}
                      {l.vehicle_status === "mechanical" && <span className="ml-2 text-[11px] text-red-600">mechanical</span>}
                    </p>
                    <span className="shrink-0">
                      <StatusBadge status={l.status} />
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-stone-900 font-semibold">
                    {formatCurrency(l.asking_price)}
                    <span className="ml-2 text-xs font-normal text-stone-500 capitalize">{l.sale_type}</span>
                    <span className="text-xs font-normal text-stone-500">
                      {" · "}
                      {l.bid_count} offer{l.bid_count === 1 ? "" : "s"}
                      {l.highest_bid ? ` (${formatCurrency(l.highest_bid)})` : ""}
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-stone-400 break-words">
                    {l.seller?.full_name || "—"} · {l.location} · {formatDate(l.created_at)}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-[11px] text-stone-400 uppercase tracking-wider border-b border-stone-100">
                  <th className="px-5 py-3">Car</th>
                  <th className="px-5 py-3">Price</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Offers</th>
                  <th className="px-5 py-3">Seller</th>
                  <th className="px-5 py-3">Location</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((l) => (
                  <tr
                    key={l.id}
                    onClick={() => router.push(`/admin/listings/${l.id}`)}
                    className="border-b border-stone-50 hover:bg-stone-50 transition-colors cursor-pointer"
                  >
                    <td className="px-5 py-3">
                      <Link href={`/admin/listings/${l.id}`} className="text-brand-600 hover:text-brand-700 font-medium text-sm">
                        {listingTitle(l)}
                      </Link>
                      {l.vehicle_status === "accident_damaged" && <span className="ml-2 text-[11px] text-red-600">damaged</span>}
                      {l.vehicle_status === "mechanical" && <span className="ml-2 text-[11px] text-red-600">mechanical</span>}
                    </td>
                    <td className="px-5 py-3 text-sm text-stone-900 font-semibold">{formatCurrency(l.asking_price)}</td>
                    <td className="px-5 py-3 text-sm text-stone-600 capitalize">{l.sale_type}</td>
                    <td className="px-5 py-3 text-sm text-stone-600">
                      {l.bid_count}
                      {l.highest_bid ? ` (${formatCurrency(l.highest_bid)})` : ""}
                    </td>
                    <td className="px-5 py-3 text-sm text-stone-600">{l.seller?.full_name || "—"}</td>
                    <td className="px-5 py-3 text-sm text-stone-500">{l.location}</td>
                    <td className="px-5 py-3">
                      <StatusBadge status={l.status} />
                    </td>
                    <td className="px-5 py-3 text-sm text-stone-400">{formatDate(l.created_at)}</td>
                    <td className="px-5 py-3 text-right">
                      <Link
                        href={`/admin/listings/${l.id}`}
                        className={`inline-block px-4 py-1.5 rounded-lg text-sm font-semibold ${
                          l.status === "pending"
                            ? "bg-brand-600 hover:bg-brand-700 text-white"
                            : "border border-stone-300 text-stone-700 hover:bg-white"
                        }`}
                      >
                        {l.status === "pending" ? "Review" : "View"}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}

        <div className="px-4 sm:px-5 py-3 border-t border-stone-100 text-xs text-stone-400">
          Showing {filtered.length} of {listings.length} listings
        </div>
      </div>
    </div>
  );
}

export default function AdminListingsPage() {
  return (
    <Suspense>
      <ListingsTable />
    </Suspense>
  );
}
