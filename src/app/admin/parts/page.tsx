"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase-client";
import { formatDate } from "@/lib/utils";
import { PARTS_PUBLIC_MIN, partsStatusColors, partsStatusLabels, partsTitle } from "@/lib/parts";
import { PartsItem, PartsListing } from "@/types";

type Row = PartsListing & { seller: { full_name: string } | null; parts_items: Pick<PartsItem, "label" | "available" | "position">[] };

export default function AdminPartsPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");

  useEffect(() => {
    let query = createClient()
      .from("parts_listings")
      .select("*, seller:profiles!parts_listings_seller_id_fkey(full_name), parts_items(label, available, position)")
      .order("created_at", { ascending: false });
    if (status) query = query.eq("status", status);
    query.then(({ data }) => {
      const list = (data as Row[]) || [];
      // Waiting for approval first
      setRows([...list.filter((r) => r.status === "pending"), ...list.filter((r) => r.status !== "pending")]);
      setLoading(false);
    });
  }, [status]);

  const liveCount = rows.filter((r) => r.status === "active").length;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-[22px] md:text-[28px] font-bold text-stone-900">Parts</h1>
        <p className="text-stone-500 text-sm mt-1">
          Approve stripping cars (single parts go live straight away). The Parts page appears in the menu once {PARTS_PUBLIC_MIN}{" "}
          listings are live{status === "" ? ` (now ${liveCount})` : ""}. Invite sellers with nambuyer.com/parts/new
        </p>
      </div>

      <div className="mb-4">
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="bg-white border border-stone-200 rounded-xl px-4 py-2.5 text-sm text-stone-900"
        >
          <option value="">All statuses</option>
          {Object.entries(partsStatusLabels).map(([v, label]) => (
            <option key={v} value={v}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-10 text-center text-stone-400">Loading...</div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center text-stone-400">No parts listings yet.</div>
        ) : (
          <ul className="divide-y divide-stone-100">
            {rows.map((r) => {
              const items = [...r.parts_items].sort((a, b) => a.position - b.position);
              return (
                <li key={r.id}>
                  <Link href={`/admin/parts/${r.id}`} className="flex items-start justify-between gap-3 p-4 hover:bg-stone-50">
                    <div className="min-w-0">
                      <p className="text-brand-600 font-medium text-sm break-words">
                        {partsTitle(r, items)}
                        <span className="ml-2 text-[11px] text-stone-500">{r.kind === "stripping" ? "stripping car" : "single part"}</span>
                      </p>
                      <p className="mt-0.5 text-xs text-stone-500 break-words">
                        {r.kind === "stripping" ? `${items.filter((i) => i.available).length} of ${items.length} parts available · ` : ""}
                        {r.seller?.full_name || "—"} · {r.location} · {formatDate(r.created_at)}
                      </p>
                    </div>
                    <span className={`shrink-0 text-[11px] font-medium px-2 py-0.5 rounded ${partsStatusColors[r.status]}`}>
                      {partsStatusLabels[r.status]}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
