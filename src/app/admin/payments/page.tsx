"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase-client";
import { errorMessage, formatCurrency, formatDate, formatDateTime, listingTitle } from "@/lib/utils";
import { Boost, BoostOption, Listing } from "@/types";

type BoostRow = Boost & {
  listing: Pick<Listing, "id" | "year" | "make" | "model"> | null;
  seller: { full_name: string } | null;
};

const statusText: Record<Boost["status"], string> = {
  awaiting_payment: "Not paid yet",
  payment_sent: "Seller says paid",
  active: "Confirmed",
  cancelled: "Cancelled",
};

export default function AdminPaymentsPage() {
  const [tab, setTab] = useState<"open" | "done">("open");
  const [rows, setRows] = useState<BoostRow[] | null>(null);
  const [options, setOptions] = useState<BoostOption[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const supabase = createClient();
    let q = supabase
      .from("boosts")
      .select("*, listing:listings(id, year, make, model), seller:profiles!boosts_seller_id_fkey(full_name)")
      .order("created_at", { ascending: false })
      .limit(200);
    q = tab === "open" ? q.in("status", ["payment_sent", "awaiting_payment"]) : q.in("status", ["active", "cancelled"]);
    const [{ data }, { data: opts }] = await Promise.all([q, supabase.from("boost_options").select("*").order("sort")]);
    const list = (data as BoostRow[]) || [];
    // Payments the seller says they made come first
    setRows(tab === "open" ? [...list.filter((b) => b.status === "payment_sent"), ...list.filter((b) => b.status !== "payment_sent")] : list);
    setOptions((opts as BoostOption[]) || []);
  }, [tab]);

  useEffect(() => {
    // Async fetch: state is set after the request resolves
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const call = async (fn: "confirm_boost" | "cancel_boost", b: BoostRow) => {
    const text =
      fn === "confirm_boost"
        ? `Confirm you received ${formatCurrency(b.price)} with reference ${b.reference}? The promotion goes live straight away.`
        : `Cancel payment request ${b.reference}?`;
    if (!confirm(text)) return;
    setBusy(true);
    setMessage("");
    const { error } = await createClient().rpc(fn, { p_boost_id: b.id });
    setMessage(error ? `Failed: ${errorMessage(error)}` : fn === "confirm_boost" ? `${b.reference} confirmed and live.` : `${b.reference} cancelled.`);
    setBusy(false);
    load();
  };

  const updatePrice = async (o: BoostOption, price: string) => {
    const value = Number(price);
    if (!value || value === o.price) return;
    const { error } = await createClient().from("boost_options").update({ price: value }).eq("kind", o.kind);
    setMessage(error ? `Failed: ${errorMessage(error)}` : `${o.label} price changed to ${formatCurrency(value)}.`);
    load();
  };

  const anyOn = options.some((o) => o.active);

  const setActive = async (kinds: string[], active: boolean) => {
    const { error } = await createClient().from("boost_options").update({ active }).in("kind", kinds);
    setMessage(error ? `Failed: ${errorMessage(error)}` : active ? "Promotions switched on for sellers." : "Promotions switched off.");
    load();
  };

  const setAll = (active: boolean) => {
    if (active && !confirm("Switch paid promotions on? Sellers with live cars will see the prices and your bank details.")) return;
    setActive(options.map((o) => o.kind), active);
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-[22px] md:text-[28px] font-bold text-stone-900">Payments</h1>
        <p className="text-stone-500 text-sm mt-1">
          Match EFT payments in your bank account by reference, then confirm to switch the promotion on.
        </p>
      </div>

      {message && (
        <div
          className={`p-3 rounded-xl mb-4 text-sm break-words ${
            message.startsWith("Failed") ? "bg-red-50 border border-red-200 text-red-600" : "bg-brand-50 border border-brand-200 text-brand-700"
          }`}
        >
          {message}
        </div>
      )}

      <div className="flex gap-1 border-b border-stone-200 mb-4">
        {(["open", "done"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px ${
              tab === t ? "border-brand-600 text-brand-600" : "border-transparent text-stone-500 hover:text-stone-900"
            }`}
          >
            {t === "open" ? "To confirm" : "History"}
          </button>
        ))}
      </div>

      {rows === null ? (
        <p className="text-stone-400">Loading...</p>
      ) : rows.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center text-stone-400">Nothing here.</div>
      ) : (
        <>
        {/* Phones: one card per payment, buttons full width */}
        <div className="md:hidden space-y-3">
          {rows.map((b) => (
            <div key={b.id} className="bg-white rounded-2xl border border-stone-200 shadow-sm p-4 text-sm">
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 font-mono font-bold break-all">{b.reference}</p>
                <p className="shrink-0 font-semibold">{formatCurrency(b.price)}</p>
              </div>
              <p className="mt-1">
                {options.find((o) => o.kind === b.kind)?.label || b.kind}
                {b.days > 0 && <span className="text-stone-400"> · {b.days} days</span>}
                {b.ends_at && <span className="text-xs text-stone-400"> · until {formatDate(b.ends_at)}</span>}
              </p>
              <div className="mt-1 min-w-0">
                {b.listing ? (
                  <Link href={`/admin/listings/${b.listing.id}`} className="text-brand-600 font-medium break-words">
                    {listingTitle(b.listing)}
                  </Link>
                ) : (
                  "—"
                )}
                <p className="text-xs text-stone-400 break-words">
                  {b.seller?.full_name || "—"} · {formatDateTime(b.created_at)}
                </p>
              </div>
              <p className={`mt-2 ${b.status === "payment_sent" ? "text-amber-700 font-semibold" : "text-stone-600"}`}>{statusText[b.status]}</p>
              {(b.status === "awaiting_payment" || b.status === "payment_sent") && (
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => call("confirm_boost", b)}
                    disabled={busy}
                    className="flex-1 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold disabled:opacity-50"
                  >
                    Payment received
                  </button>
                  <button
                    onClick={() => call("cancel_boost", b)}
                    disabled={busy}
                    className="px-4 py-2.5 rounded-xl border border-stone-300 text-sm text-stone-500 hover:text-red-600 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="hidden md:block bg-white rounded-2xl border border-stone-200 shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] text-stone-400 uppercase tracking-wider border-b border-stone-100">
                <th className="px-5 py-3">Reference</th>
                <th className="px-5 py-3">Amount</th>
                <th className="px-5 py-3">Promotion</th>
                <th className="px-5 py-3">Car / seller</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.id} className="border-b border-stone-50">
                  <td className="px-5 py-3 font-mono font-bold">{b.reference}</td>
                  <td className="px-5 py-3 font-semibold">{formatCurrency(b.price)}</td>
                  <td className="px-5 py-3">
                    {options.find((o) => o.kind === b.kind)?.label || b.kind}
                    {b.days > 0 && <span className="text-stone-400"> · {b.days} days</span>}
                    {b.ends_at && <p className="text-xs text-stone-400">until {formatDate(b.ends_at)}</p>}
                  </td>
                  <td className="px-5 py-3">
                    {b.listing ? (
                      <Link href={`/admin/listings/${b.listing.id}`} className="text-brand-600 font-medium">
                        {listingTitle(b.listing)}
                      </Link>
                    ) : (
                      "—"
                    )}
                    <p className="text-xs text-stone-400">
                      {b.seller?.full_name || "—"} · {formatDateTime(b.created_at)}
                    </p>
                  </td>
                  <td className="px-5 py-3">
                    <span className={b.status === "payment_sent" ? "text-amber-700 font-semibold" : "text-stone-600"}>{statusText[b.status]}</span>
                  </td>
                  <td className="px-5 py-3 text-right whitespace-nowrap">
                    {(b.status === "awaiting_payment" || b.status === "payment_sent") && (
                      <>
                        <button
                          onClick={() => call("confirm_boost", b)}
                          disabled={busy}
                          className="px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold disabled:opacity-50"
                        >
                          Payment received
                        </button>
                        <button onClick={() => call("cancel_boost", b)} disabled={busy} className="ml-2 text-xs text-stone-400 hover:text-red-600">
                          Cancel
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}

      <div className="mt-8 sm:mt-10 bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 shadow-sm max-w-xl">
        <div className="flex flex-col sm:flex-row items-start justify-between gap-3 sm:gap-4 mb-4">
          <div>
            <h2 className="font-semibold text-stone-900 mb-1">Paid promotions</h2>
            <p className="text-xs text-stone-500">
              {anyOn
                ? "Sellers can buy the options that are on. New requests use the new price."
                : "Switched off: sellers don't see any promotions. Turn them on once you have enough buyers."}
            </p>
          </div>
          <button
            onClick={() => setAll(!anyOn)}
            className={`shrink-0 px-4 py-2.5 sm:py-2 rounded-xl text-sm font-semibold ${
              anyOn ? "border border-stone-300 text-stone-700 hover:bg-stone-50" : "bg-brand-600 hover:bg-brand-700 text-white"
            }`}
          >
            {anyOn ? "Switch all off" : "Switch on"}
          </button>
        </div>
        <div className="space-y-3">
          {options.map((o) => (
            <div key={o.kind} className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={o.active}
                onChange={(e) => setActive([o.kind], e.target.checked)}
                className="w-5 h-5 sm:w-4 sm:h-4 shrink-0 accent-brand-600"
                aria-label={`Offer ${o.label} to sellers`}
              />
              <span className={`flex-1 min-w-0 text-sm break-words ${o.active ? "text-stone-800" : "text-stone-400"}`}>
                {o.label}
                {o.days > 0 && <span className="text-stone-400"> ({o.days} days)</span>}
              </span>
              <span className="shrink-0 text-sm text-stone-500">N$</span>
              <input
                type="number"
                min={0}
                defaultValue={o.price}
                onBlur={(e) => updatePrice(o, e.target.value)}
                className="w-24 sm:w-28 shrink-0 bg-stone-50 border border-stone-200 rounded-lg px-3 py-2 sm:py-1.5 text-sm"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
