"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Bell, Check } from "lucide-react";
import { createClient } from "@/lib/supabase-client";
import { useAuth } from "@/lib/useAuth";
import { authHref, useHasAccount } from "@/lib/accountMemory";
import { conditionFilters, errorMessage, formatCurrency, natisLabels } from "@/lib/utils";
import { SavedSearch } from "@/types";

export type SearchFilters = Pick<
  SavedSearch,
  "make" | "model" | "max_price" | "location" | "vehicle_status" | "sale_type" | "natis_status"
>;

const MAX_SAVED = 10;

export function describeSearch(s: SearchFilters): string {
  const parts = [
    s.make,
    s.model ? `"${s.model}"` : null,
    conditionFilters.find((c) => c.status === s.vehicle_status)?.label.toLowerCase() || null,
    s.natis_status ? `NaTIS ${natisLabels[s.natis_status].label.toLowerCase()}` : null,
    s.sale_type === "auction" ? "auctions" : s.sale_type === "offers" ? "offers" : null,
    s.max_price ? `under ${formatCurrency(s.max_price)}` : null,
    s.location ? `in ${s.location}` : null,
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : "Any car";
}

export default function SaveSearchButton({ filters }: { filters: SearchFilters }) {
  const { user } = useAuth();
  const hasAccount = useHasAccount();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState("");

  const hasFilter = Object.values(filters).some((v) => v !== null && v !== "");

  const save = async () => {
    if (!user) {
      const qs = searchParams.toString();
      router.push(authHref(hasAccount, `${pathname}${qs ? `?${qs}` : ""}`));
      return;
    }
    setState("saving");
    setError("");
    const supabase = createClient();
    const { count } = await supabase.from("saved_searches").select("id", { count: "exact", head: true }).eq("user_id", user.id);
    if ((count || 0) >= MAX_SAVED) {
      setError(`You can save up to ${MAX_SAVED} searches. Remove one under My account.`);
      setState("idle");
      return;
    }
    const { error: insertError } = await supabase.from("saved_searches").insert({ user_id: user.id, ...filters });
    if (insertError) {
      setError(errorMessage(insertError));
      setState("idle");
      return;
    }
    setState("saved");
  };

  if (state === "saved") {
    return (
      <span className="inline-flex items-center gap-1.5 text-brand-700 font-medium">
        <Check className="w-4 h-4 shrink-0" />
        Saved. We&apos;ll tell you when a match is listed.
      </span>
    );
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button
        onClick={save}
        disabled={state === "saving" || !hasFilter}
        title={hasFilter ? `Alert me about: ${describeSearch(filters)}` : "Choose a filter first"}
        className="inline-flex items-center gap-1.5 px-3 py-2 lg:py-1.5 rounded-lg border border-brand-600 text-brand-700 font-medium hover:bg-brand-50 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <Bell className="w-4 h-4 shrink-0" />
        {state === "saving" ? "Saving..." : "Alert me about new matches"}
      </button>
      {error && <span className="text-red-600 text-xs">{error}</span>}
    </span>
  );
}
