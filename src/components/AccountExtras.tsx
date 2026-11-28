"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { BadgeCheck, Clock, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase-client";
import { uploadPrivateDoc } from "@/lib/privateDocs";
import { conditionFilters, errorMessage, formatDate } from "@/lib/utils";
import { Profile, SavedSearch } from "@/types";
import DocPicker from "./DocPicker";
import { describeSearch } from "./SaveSearchButton";

function searchHref(s: SavedSearch) {
  const p = new URLSearchParams();
  if (s.make) p.set("make", s.make);
  if (s.model) p.set("q", s.model);
  if (s.location) p.set("location", s.location);
  if (s.sale_type) p.set("sale", s.sale_type);
  const condition = conditionFilters.find((c) => c.status === s.vehicle_status);
  if (condition) p.set("type", condition.value);
  if (s.natis_status) p.set("natis", s.natis_status);
  return `/cars${p.toString() ? `?${p}` : ""}`;
}

export function SavedSearches({ user }: { user: User }) {
  const [items, setItems] = useState<SavedSearch[] | null>(null);

  useEffect(() => {
    createClient()
      .from("saved_searches")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => setItems((data as SavedSearch[]) || []));
  }, [user.id]);

  const remove = async (id: string) => {
    await createClient().from("saved_searches").delete().eq("id", id);
    setItems((list) => (list || []).filter((s) => s.id !== id));
  };

  if (items === null) return <p className="text-stone-400 text-sm">Loading...</p>;

  if (items.length === 0) {
    return (
      <div className="text-center py-16 border border-dashed border-stone-200 rounded-xl bg-white">
        <p className="text-stone-500 mb-1">No saved searches yet.</p>
        <p className="text-sm text-stone-400 mb-4">
          Choose filters on the browse page and tap &quot;Alert me about new matches&quot;.
        </p>
        <Link href="/cars" className="inline-block bg-brand-600 text-white px-5 py-2.5 rounded-lg text-sm font-semibold">
          Browse cars
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-sm text-stone-500 mb-3">We notify you (on NamBuyer and by email) when a new car matches.</p>
      {items.map((s) => (
        <div key={s.id} className="flex items-center gap-3 bg-white border border-stone-200 rounded-xl p-4">
          <Link href={searchHref(s)} className="flex-1 min-w-0">
            <p className="font-medium text-stone-900 truncate">{describeSearch(s)}</p>
            <p className="text-xs text-stone-400 mt-0.5">Saved {formatDate(s.created_at)}</p>
          </Link>
          <button onClick={() => remove(s.id)} className="p-2.5 -mr-1.5 shrink-0 text-stone-400 hover:text-red-600" aria-label="Delete saved search">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function EmailToggle({ user, profile }: { user: User; profile: Profile | null }) {
  const [on, setOn] = useState(profile?.email_notifications ?? true);
  const [saving, setSaving] = useState(false);

  const toggle = async () => {
    const next = !on;
    setSaving(true);
    setOn(next);
    const { error } = await createClient().from("profiles").update({ email_notifications: next }).eq("id", user.id);
    if (error) setOn(!next);
    setSaving(false);
  };

  return (
    <label className="flex items-start gap-3 bg-white border border-stone-200 rounded-xl p-5 max-w-lg cursor-pointer">
      <input type="checkbox" checked={on} onChange={toggle} disabled={saving} className="mt-1 w-4 h-4 shrink-0 accent-brand-600" />
      <span>
        <span className="block text-sm font-medium text-stone-900">Email me about offers, messages and saved-search matches</span>
        <span className="block text-xs text-stone-500 mt-0.5">You will still see everything under Notifications.</span>
      </span>
    </label>
  );
}

export function VerifySeller({ user, profile }: { user: User; profile: Profile | null }) {
  const [status, setStatus] = useState(profile?.verification_status || "none");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      const supabase = createClient();
      for (const f of files) await uploadPrivateDoc(supabase, user.id, f, "id_document");
      setFiles([]);
      setStatus("pending");
    } catch (err) {
      setError(errorMessage(err, "Upload failed. Please try again."));
    }
    setBusy(false);
  };

  return (
    <div className="bg-white border border-stone-200 rounded-xl p-5 max-w-lg space-y-3">
      <p className="font-semibold text-stone-900 flex items-center gap-2">
        <BadgeCheck className="w-5 h-5 text-brand-600" />
        Verified seller badge
      </p>

      {status === "verified" ? (
        <p className="text-sm text-brand-700">You are verified. Your listings show the Verified seller badge.</p>
      ) : status === "pending" ? (
        <p className="text-sm text-stone-600 flex items-start sm:items-center gap-2">
          <Clock className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0" />
          We received your ID. Our team will check it and may call the phone number on your profile.
        </p>
      ) : (
        <>
          <p className="text-sm text-stone-600">
            Buyers trust verified sellers more. Upload a photo of your Namibian ID or passport. We check it against your
            name and call your phone number to confirm.
          </p>
          {status === "rejected" && (
            <p className="text-sm text-red-600">We could not verify the last ID you sent. Please upload a clear photo.</p>
          )}
          <DocPicker files={files} onChange={setFiles} max={2} label="Add photo of your ID" />
          {error && <p className="text-sm text-red-600">{error}</p>}
          {files.length > 0 && (
            <button
              onClick={submit}
              disabled={busy}
              className="w-full py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold disabled:bg-stone-300"
            >
              {busy ? "Uploading..." : "Send for verification"}
            </button>
          )}
        </>
      )}
    </div>
  );
}
