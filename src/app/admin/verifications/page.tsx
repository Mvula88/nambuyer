"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase-client";
import { errorMessage, formatDateTime } from "@/lib/utils";
import { PrivateDocument, Profile } from "@/types";
import PrivateDocViewer from "@/components/PrivateDocViewer";

type Pending = Pick<Profile, "id" | "full_name" | "location" | "created_at" | "verification_status"> & {
  phone: string | null;
  docs: PrivateDocument[];
};

export default function AdminVerificationsPage() {
  const [rows, setRows] = useState<Pending[] | null>(null);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, full_name, location, created_at, verification_status")
      .eq("verification_status", "pending")
      .order("created_at", { ascending: true });
    const ids = (profiles || []).map((p) => p.id);
    if (ids.length === 0) {
      setRows([]);
      return;
    }
    const [{ data: contacts }, { data: docs }] = await Promise.all([
      supabase.from("profile_contacts").select("user_id, phone").in("user_id", ids),
      supabase
        .from("private_documents")
        .select("*")
        .in("doc_type", ["id_document", "selfie"])
        .in("owner_id", ids)
        .order("created_at", { ascending: false }),
    ]);
    setRows(
      (profiles || []).map((p) => ({
        ...(p as Pending),
        phone: contacts?.find((c) => c.user_id === p.id)?.phone || null,
        docs: ((docs as PrivateDocument[]) || []).filter((d) => d.owner_id === p.id),
      }))
    );
  }, []);

  useEffect(() => {
    // Async fetch: state is set after the request resolves
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const decide = async (p: Pending, verification_status: "verified" | "rejected") => {
    setMessage("");
    const { error } = await createClient().from("profiles").update({ verification_status }).eq("id", p.id);
    setMessage(error ? `Failed: ${errorMessage(error)}` : `${p.full_name || "Member"} ${verification_status === "verified" ? "verified" : "rejected"}.`);
    load();
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-[22px] md:text-[28px] font-bold text-stone-900">ID verification</h1>
        <p className="text-stone-500 text-sm mt-1">
          Buyers and sellers upload their ID before making or accepting an offer. They can go ahead straight away, so check soon: the ID must match the name on the account. Call the phone number if anything looks off.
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

      {rows === null ? (
        <p className="text-stone-400">Loading...</p>
      ) : rows.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center text-stone-400">No IDs waiting.</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {rows.map((p) => (
            <div key={p.id} className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 shadow-sm space-y-3">
              <div className="min-w-0 break-words">
                <p className="font-semibold text-stone-900">{p.full_name || "No name"}</p>
                <p className="text-sm text-stone-500">
                  {p.location || "No town"} · member since {formatDateTime(p.created_at)}
                </p>
                {p.phone ? (
                  <a href={`tel:${p.phone}`} className="inline-block py-2 sm:py-0 text-sm font-medium text-brand-600">
                    Call {p.phone}
                  </a>
                ) : (
                  <p className="text-sm text-red-600">No phone number on file</p>
                )}
              </div>
              <div className="space-y-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-stone-700 mb-1.5">ID</p>
                  <PrivateDocViewer docs={p.docs.filter((d) => d.doc_type === "id_document")} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-stone-700 mb-1.5">Selfie</p>
                  {p.docs.some((d) => d.doc_type === "selfie") ? (
                    <PrivateDocViewer docs={p.docs.filter((d) => d.doc_type === "selfie")} />
                  ) : (
                    <p className="text-xs text-stone-500">None. Sent before selfies were required.</p>
                  )}
                </div>
              </div>
              <p className="text-xs text-stone-500">Check the face in the selfie is the same person as the ID photo, and the name matches the account.</p>
              <div className="flex gap-2">
                <button
                  onClick={() => decide(p, "verified")}
                  className="flex-1 py-2.5 sm:py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold"
                >
                  Verify ID
                </button>
                <button
                  onClick={() => decide(p, "rejected")}
                  className="flex-1 py-2.5 sm:py-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-sm font-semibold"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
