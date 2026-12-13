"use client";

import { useCallback, useEffect, useState } from "react";
import { Rocket } from "lucide-react";
import { createClient } from "@/lib/supabase-client";
import { bankDetails, proofOfPaymentWhatsApp } from "@/lib/payment";
import { errorMessage, formatCurrency, formatDate } from "@/lib/utils";
import { Boost, BoostOption, Listing } from "@/types";

/** Seller buys a Featured / Urgent / Bump boost for their live listing (manual EFT, admin confirms). */
export default function PromotePanel({ listing }: { listing: Pick<Listing, "id" | "featured_until" | "urgent_until"> }) {
  const [options, setOptions] = useState<BoostOption[]>([]);
  const [boosts, setBoosts] = useState<Boost[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const supabase = createClient();
    const [{ data: opts }, { data: mine }] = await Promise.all([
      supabase.from("boost_options").select("*").eq("active", true).order("sort"),
      supabase.from("boosts").select("*").eq("listing_id", listing.id).order("created_at", { ascending: false }),
    ]);
    setOptions((opts as BoostOption[]) || []);
    setBoosts((mine as Boost[]) || []);
  }, [listing.id]);

  useEffect(() => {
    // Async fetch: state is set after the request resolves
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const call = async (fn: string, args: Record<string, string>) => {
    setBusy(true);
    setError("");
    const { error: rpcError } = await createClient().rpc(fn, args);
    if (rpcError) setError(errorMessage(rpcError));
    await load();
    setBusy(false);
  };

  const open = boosts.filter((b) => b.status === "awaiting_payment" || b.status === "payment_sent");
  const now = new Date();
  const liveUntil = {
    featured: listing.featured_until && new Date(listing.featured_until) > now ? listing.featured_until : null,
    urgent: listing.urgent_until && new Date(listing.urgent_until) > now ? listing.urgent_until : null,
  };

  // Promotions are switched off (Admin → Payments) and nothing is running or waiting: show nothing
  if (options.length === 0 && open.length === 0 && !liveUntil.featured && !liveUntil.urgent) return null;

  return (
    <div className="bg-white rounded-xl border border-stone-200 p-4 sm:p-5 space-y-3">
      <p className="flex items-center gap-2 font-semibold text-stone-900 text-sm">
        <Rocket className="w-4 h-4 text-brand-600" />
        Sell faster: promote this car
      </p>

      {(liveUntil.featured || liveUntil.urgent) && (
        <div className="text-xs text-brand-800 bg-brand-50 border border-brand-200 rounded-lg px-3 py-2 space-y-0.5">
          {liveUntil.featured && <p>Featured until {formatDate(liveUntil.featured)}</p>}
          {liveUntil.urgent && <p>Urgent sale badge until {formatDate(liveUntil.urgent)}</p>}
        </div>
      )}

      {open.map((b) => {
        const opt = options.find((o) => o.kind === b.kind);
        return (
          <div key={b.id} className="bg-stone-50 border border-stone-200 border-l-4 border-l-amber-500 rounded-lg p-3 text-sm space-y-2">
            <p className="font-semibold text-stone-900">
              {opt?.label || b.kind}: pay {formatCurrency(b.price)}
            </p>
            <div className="text-xs text-stone-700 space-y-0.5 break-words">
              <p>Bank: {bankDetails.bank}</p>
              <p>Account name: {bankDetails.accountName}</p>
              <p>Account number: {bankDetails.accountNumber}</p>
              <p>Account type: {bankDetails.accountType}</p>
              <p>
                Branch: {bankDetails.branch} · code {bankDetails.branchCode}
              </p>
              <p>
                Reference: <span className="font-mono font-bold text-sm break-all">{b.reference}</span>
              </p>
            </div>
            <p className="text-xs text-stone-600">
              Use the reference exactly, so we can match your payment. Send proof of payment on{" "}
              <a
                href={`https://wa.me/${proofOfPaymentWhatsApp}?text=${encodeURIComponent(`Proof of payment for ${b.reference}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-medium"
              >
                WhatsApp
              </a>{" "}
              to go live faster.
            </p>
            {b.status === "payment_sent" ? (
              <p className="text-xs font-medium text-brand-700">Thanks! We&apos;re checking your payment, usually within a few hours.</p>
            ) : (
              <div className="flex gap-2">
                <button
                  onClick={() => call("mark_boost_paid", { p_boost_id: b.id })}
                  disabled={busy}
                  className="flex-1 py-2.5 sm:py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold disabled:bg-stone-300"
                >
                  I have paid
                </button>
                <button
                  onClick={() => call("cancel_boost", { p_boost_id: b.id })}
                  disabled={busy}
                  className="px-4 sm:px-3 py-2.5 sm:py-2 rounded-lg border border-stone-300 text-xs text-stone-600 hover:bg-white"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        );
      })}

      <div className="space-y-2">
        {options
          .filter((o) => !open.some((b) => b.kind === o.kind))
          .map((o) => (
            <button
              key={o.kind}
              onClick={() => call("request_boost", { p_listing_id: listing.id, p_kind: o.kind })}
              disabled={busy}
              className="w-full text-left border border-stone-200 hover:border-brand-500 rounded-lg p-3 transition-colors disabled:opacity-50"
            >
              <span className="flex items-center justify-between gap-2">
                <span className="font-semibold text-sm text-stone-900 min-w-0">{o.label}</span>
                <span className="font-bold text-sm text-brand-700 shrink-0 whitespace-nowrap">{formatCurrency(o.price)}</span>
              </span>
              <span className="block text-xs text-stone-500 mt-0.5">{o.description}</span>
            </button>
          ))}
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      <p className="text-[11px] text-stone-400">Pay by EFT. Your promotion starts once we confirm the payment.</p>
    </div>
  );
}
