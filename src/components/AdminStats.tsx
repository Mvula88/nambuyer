"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase-client";
import { formatCurrency } from "@/lib/utils";

interface Stats {
  weekly: { week: string; listings: number; offers: number; sold: number; signups: number }[];
  sources: { source: string; signups: number; last30: number }[];
  totals: {
    users: number;
    sellers: number;
    live: number;
    sold: number;
    offers: number;
    open_reports: number;
    payments_to_confirm: number;
    verifications_pending: number;
    revenue_month: number;
    revenue_total: number;
  };
}

const series = [
  { key: "listings", label: "New listings" },
  { key: "offers", label: "Offers & bids" },
  { key: "sold", label: "Cars sold" },
  { key: "signups", label: "Sign-ups" },
] as const;

function weekLabel(iso: string) {
  return new Date(iso).toLocaleDateString("en-NA", { day: "numeric", month: "short" });
}

/** One small bar chart per metric for the last 8 weeks. */
function WeeklyBars({ data, field, label }: { data: Stats["weekly"]; field: (typeof series)[number]["key"]; label: string }) {
  const max = Math.max(1, ...data.map((d) => d[field]));
  const thisWeek = data[data.length - 1]?.[field] ?? 0;
  const lastWeek = data[data.length - 2]?.[field] ?? 0;
  return (
    <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 shadow-sm">
      <p className="text-xs text-stone-500 uppercase tracking-wider">{label}</p>
      <p className="text-2xl font-bold text-stone-900 mt-1">
        {thisWeek}
        <span className="text-xs font-medium text-stone-400 ml-2">this week · {lastWeek} last week</span>
      </p>
      <div className="mt-4 flex items-end gap-1.5 h-20" role="img" aria-label={`${label} per week for the last 8 weeks`}>
        {data.map((d, i) => (
          <div key={d.week} className="flex-1 flex flex-col items-center justify-end h-full group">
            <span className="text-[10px] text-stone-500 opacity-0 group-hover:opacity-100">{d[field]}</span>
            <div
              className={`w-full rounded-t ${i === data.length - 1 ? "bg-brand-600" : "bg-brand-200"}`}
              style={{ height: `${Math.max(3, (d[field] / max) * 100)}%` }}
              title={`Week of ${weekLabel(d.week)}: ${d[field]}`}
            />
          </div>
        ))}
      </div>
      <div className="flex justify-between text-[10px] text-stone-400 mt-1">
        <span>{data[0] && weekLabel(data[0].week)}</span>
        <span>this week</span>
      </div>
    </div>
  );
}

export default function AdminStats() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    createClient()
      .rpc("admin_stats")
      .then(({ data, error: rpcError }) => {
        if (rpcError) setError(rpcError.message);
        else setStats(data as Stats);
      });
  }, []);

  if (error) return <p className="text-sm text-red-600">Could not load stats: {error}</p>;
  if (!stats) return <p className="text-stone-400 text-sm">Loading stats...</p>;

  const t = stats.totals;
  const todo = [
    { n: t.payments_to_confirm, label: "payments to confirm", href: "/admin/payments" },
    { n: t.open_reports, label: "open reports", href: "/admin/reports" },
    { n: t.verifications_pending, label: "IDs to check", href: "/admin/verifications" },
  ].filter((x) => x.n > 0);
  const maxSource = Math.max(1, ...stats.sources.map((s) => s.signups));

  return (
    <div className="space-y-6">
      {todo.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {todo.map((x) => (
            <Link
              key={x.href}
              href={x.href}
              className="px-4 py-2.5 sm:py-2 rounded-xl bg-white border border-stone-200 border-l-4 border-l-amber-500 text-stone-800 text-sm font-semibold hover:bg-stone-50"
            >
              {x.n} {x.label}
            </Link>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 shadow-sm min-w-0">
          <p className="text-xs text-stone-500 uppercase tracking-wider break-words">Promotion income this month</p>
          <p className="text-xl sm:text-2xl font-bold text-stone-900 mt-1 break-words">{formatCurrency(t.revenue_month)}</p>
          <p className="text-xs text-stone-400 mt-1">{formatCurrency(t.revenue_total)} all time</p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 shadow-sm min-w-0">
          <p className="text-xs text-stone-500 uppercase tracking-wider break-words">Members</p>
          <p className="text-2xl font-bold text-stone-900 mt-1">{t.users}</p>
          <p className="text-xs text-stone-400 mt-1">{t.sellers} sellers</p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 shadow-sm min-w-0">
          <p className="text-xs text-stone-500 uppercase tracking-wider break-words">Live / sold</p>
          <p className="text-2xl font-bold text-stone-900 mt-1">
            {t.live} <span className="text-stone-300">/</span> {t.sold}
          </p>
          <p className="text-xs text-stone-400 mt-1">cars</p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 shadow-sm min-w-0">
          <p className="text-xs text-stone-500 uppercase tracking-wider break-words">Offers & bids</p>
          <p className="text-2xl font-bold text-stone-900 mt-1">{t.offers}</p>
          <p className="text-xs text-stone-400 mt-1">all time</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {series.map((s) => (
          <WeeklyBars key={s.key} data={stats.weekly} field={s.key} label={s.label} />
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 shadow-sm">
        <h2 className="font-semibold text-stone-900">Where sign-ups came from</h2>
        <p className="text-xs text-stone-500 mt-1 mb-4">
          Based on the first link someone used to reach NamBuyer. Add <code className="bg-stone-100 px-1 rounded break-all">?utm_source=facebook&amp;utm_campaign=your-ad-name</code>{" "}
          to your ad links to see each campaign.
        </p>
        {stats.sources.length === 0 ? (
          <p className="text-sm text-stone-400">No sign-ups yet.</p>
        ) : (
          <div className="space-y-2.5">
            {stats.sources.map((s) => (
              <div key={s.source} className="grid grid-cols-[5.5rem_1fr_auto] sm:grid-cols-[8rem_1fr_6rem] items-center gap-2 sm:gap-3 text-sm">
                <span className="truncate text-stone-700 capitalize">{s.source}</span>
                <div className="h-3 bg-stone-100 rounded-full overflow-hidden">
                  <div className="h-full bg-brand-500 rounded-full" style={{ width: `${(s.signups / maxSource) * 100}%` }} />
                </div>
                <span className="text-right text-stone-900 font-semibold">
                  {s.signups} <span className="block sm:inline text-xs font-normal text-stone-400">({s.last30} in 30d)</span>
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
