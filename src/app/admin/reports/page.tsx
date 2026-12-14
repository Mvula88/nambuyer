"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase-client";
import { errorMessage, formatDateTime, listingTitle, reportReasonLabels } from "@/lib/utils";
import { Listing, ListingReport } from "@/types";
import StatusBadge from "@/components/StatusBadge";

type ReportRow = ListingReport & {
  listing: Pick<Listing, "id" | "year" | "make" | "model" | "status"> | null;
  reporter: { full_name: string } | null;
};

export default function AdminReportsPage() {
  const [filter, setFilter] = useState<"open" | "all">("open");
  const [reports, setReports] = useState<ReportRow[] | null>(null);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    let q = createClient()
      .from("listing_reports")
      .select("*, listing:listings(id, year, make, model, status), reporter:profiles!listing_reports_reporter_id_fkey(full_name)")
      .order("created_at", { ascending: false })
      .limit(200);
    if (filter === "open") q = q.eq("status", "open");
    const { data } = await q;
    setReports((data as ReportRow[]) || []);
  }, [filter]);

  useEffect(() => {
    // Async fetch: state is set after the request resolves
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const act = async (r: ReportRow, status: "resolved" | "dismissed", takeDown = false) => {
    setMessage("");
    const supabase = createClient();
    if (takeDown && r.listing) {
      if (!confirm("Take this listing down? Buyers will no longer see it.")) return;
      const { error } = await supabase.from("listings").update({ status: "withdrawn" }).eq("id", r.listing.id);
      if (error) return setMessage(`Failed: ${errorMessage(error)}`);
    }
    // Close every open report for the same listing at once
    const { error } = await supabase
      .from("listing_reports")
      .update({ status })
      .eq("listing_id", r.listing_id)
      .eq("status", "open");
    if (error) return setMessage(`Failed: ${errorMessage(error)}`);
    load();
  };

  const counts = (reports || []).reduce<Record<string, number>>((acc, r) => {
    if (r.status === "open") acc[r.listing_id] = (acc[r.listing_id] || 0) + 1;
    return acc;
  }, {});

  return (
    <div>
      <div className="mb-6 flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-[22px] md:text-[28px] font-bold text-stone-900">Reports</h1>
          <p className="text-stone-500 text-sm mt-1">Listings that buyers flagged as suspicious or wrong</p>
        </div>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as "open" | "all")}
          className="bg-white border border-stone-200 rounded-xl px-4 py-2.5 sm:py-2 text-sm"
        >
          <option value="open">Open reports</option>
          <option value="all">All reports</option>
        </select>
      </div>

      {message && <div className="p-3 rounded-xl mb-4 text-sm break-words bg-red-50 border border-red-200 text-red-600">{message}</div>}

      {reports === null ? (
        <p className="text-stone-400">Loading...</p>
      ) : reports.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center text-stone-400">No reports. All clear.</div>
      ) : (
        <div className="space-y-3">
          {reports.map((r) => (
            <div key={r.id} className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="min-w-0 break-words">
                  <p className="font-semibold text-stone-900">{reportReasonLabels[r.reason]}</p>
                  {r.listing ? (
                    <Link href={`/admin/listings/${r.listing.id}`} className="text-sm text-brand-600 font-medium">
                      {listingTitle(r.listing)}
                    </Link>
                  ) : (
                    <p className="text-sm text-stone-400">Listing deleted</p>
                  )}
                  <p className="text-xs text-stone-400 mt-1">
                    By {r.reporter?.full_name || "a member"} · {formatDateTime(r.created_at)}
                    {counts[r.listing_id] > 1 && (
                      <span className="ml-2 text-red-600 font-semibold">{counts[r.listing_id]} open reports on this car</span>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {r.listing && <StatusBadge status={r.listing.status} />}
                  <span className="text-xs text-stone-500 capitalize">{r.status}</span>
                </div>
              </div>
              {r.details && <p className="mt-3 text-sm text-stone-700 whitespace-pre-line break-words bg-stone-50 rounded-lg p-3">{r.details}</p>}
              {r.status === "open" && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {r.listing?.status === "active" && (
                    <button
                      onClick={() => act(r, "resolved", true)}
                      className="flex-1 sm:flex-none px-4 py-2.5 sm:py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold"
                    >
                      Take listing down
                    </button>
                  )}
                  <button
                    onClick={() => act(r, "resolved")}
                    className="flex-1 sm:flex-none px-4 py-2.5 sm:py-2 rounded-xl border border-stone-300 text-sm font-semibold text-stone-700 hover:bg-stone-50"
                  >
                    Mark handled
                  </button>
                  <button onClick={() => act(r, "dismissed")} className="px-4 py-2.5 sm:py-2 rounded-xl text-sm text-stone-500 hover:text-stone-900">
                    Dismiss
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
