"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase-client";
import { formatCurrency, formatDate, listingTitle } from "@/lib/utils";
import { Listing } from "@/types";
import StatsCard from "@/components/StatsCard";
import StatusBadge from "@/components/StatusBadge";
import AdminStats from "@/components/AdminStats";

interface Stats {
  pending: number;
  active: number;
  soldThisMonth: number;
  scrapOpen: number;
  users: number;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats>({ pending: 0, active: 0, soldThisMonth: 0, scrapOpen: 0, users: 0 });
  const [queue, setQueue] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      const supabase = createClient();

      const [{ data: all }, { count: users }] = await Promise.all([
        supabase.from("listings").select("*").order("created_at", { ascending: true }),
        supabase.from("profiles").select("id", { count: "exact", head: true }),
      ]);

      if (all) {
        const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
        setStats({
          pending: all.filter((l) => l.status === "pending" && l.vehicle_status !== "end_of_life").length,
          scrapOpen: all.filter((l) => l.status === "pending" && l.vehicle_status === "end_of_life").length,
          active: all.filter((l) => l.status === "active").length,
          soldThisMonth: all.filter((l) => l.status === "sold" && new Date(l.updated_at) >= monthStart).length,
          users: users || 0,
        });
        setQueue((all as Listing[]).filter((l) => l.status === "pending" && l.vehicle_status !== "end_of_life").slice(0, 10));
      }
      setLoading(false);
    };

    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-stone-400">Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 sm:mb-8">
        <h1 className="text-[22px] md:text-[28px] font-bold text-stone-900">Dashboard</h1>
        <p className="text-stone-500 text-sm mt-1">Marketplace overview</p>
        {stats.scrapOpen > 0 && (
          <Link
            href="/admin/scrap"
            className="inline-block mt-3 px-4 py-2.5 sm:py-2 rounded-xl bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800"
          >
            {stats.scrapOpen} scrap car{stats.scrapOpen === 1 ? "" : "s"} to follow up
          </Link>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8">
        <StatsCard title="Awaiting Approval" value={stats.pending} color="yellow" />
        <StatsCard title="Live Listings" value={stats.active} color="blue" />
        <StatsCard title="Sold This Month" value={stats.soldThisMonth} color="green" />
        <StatsCard title="Registered Users" value={stats.users} color="purple" />
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 shadow-sm mb-6 sm:mb-8">
        <div className="p-4 sm:p-5 border-b border-stone-200 flex items-center justify-between gap-3">
          <h2 className="font-semibold text-stone-900">Approval queue (oldest first)</h2>
          <Link href="/admin/listings?status=pending" className="shrink-0 py-2 -my-2 text-sm text-brand-600 hover:text-brand-700 font-medium">
            View All
          </Link>
        </div>

        {queue.length === 0 ? (
          <div className="p-10 text-center text-stone-400">Nothing waiting for approval.</div>
        ) : (
          <>
          {/* Phones: one tappable card per car */}
          <ul className="md:hidden divide-y divide-stone-100">
            {queue.map((l) => (
              <li key={l.id}>
                <Link href={`/admin/listings/${l.id}`} className="flex items-center gap-3 p-4 hover:bg-stone-50">
                  <div className="flex-1 min-w-0">
                    <p className="text-brand-600 font-medium text-sm break-words">{listingTitle(l)}</p>
                    <p className="text-sm text-stone-900 font-semibold">{formatCurrency(l.asking_price)}</p>
                    <p className="text-xs text-stone-400 mt-0.5 break-words">
                      {l.location} · {formatDate(l.created_at)}
                    </p>
                  </div>
                  <span className="shrink-0 px-4 py-2.5 rounded-lg text-sm font-semibold bg-brand-600 text-white">Review</span>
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
                  <th className="px-5 py-3">Location</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Submitted</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {queue.map((l) => (
                  <tr key={l.id} className="border-b border-stone-50 hover:bg-stone-50 transition-colors">
                    <td className="px-5 py-3">
                      <Link href={`/admin/listings/${l.id}`} className="text-brand-600 hover:text-brand-700 font-medium text-sm">
                        {listingTitle(l)}
                      </Link>
                    </td>
                    <td className="px-5 py-3 text-sm text-stone-900 font-semibold">{formatCurrency(l.asking_price)}</td>
                    <td className="px-5 py-3 text-sm text-stone-500">{l.location}</td>
                    <td className="px-5 py-3">
                      <StatusBadge status={l.status} />
                    </td>
                    <td className="px-5 py-3 text-sm text-stone-400">{formatDate(l.created_at)}</td>
                    <td className="px-5 py-3 text-right">
                      <Link
                        href={`/admin/listings/${l.id}`}
                        className="inline-block px-4 py-1.5 rounded-lg text-sm font-semibold bg-brand-600 hover:bg-brand-700 text-white"
                      >
                        Review
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      <h2 className="text-lg font-bold text-stone-900 mb-4">Stats</h2>
      <AdminStats />
    </div>
  );
}
