"use client";

import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, Clock, FileWarning } from "lucide-react";
import { createClient } from "@/lib/supabase-client";
import { uploadPrivateDoc } from "@/lib/privateDocs";
import { errorMessage } from "@/lib/utils";
import { PapersStatus, PrivateDocument } from "@/types";
import DocPicker from "./DocPicker";
import { CarCheckHelp, RegistrationHelp } from "./CarDocumentsHelp";

/**
 * Seller's view of the private documents on their own listing: the registration
 * certificate and the car check photo (licence disc or VIN). Lets them add what's missing.
 */
export default function PapersPanel({
  listingId,
  userId,
  status,
  onChanged,
}: {
  listingId: string;
  userId: string;
  status: PapersStatus;
  onChanged: () => void;
}) {
  const [have, setHave] = useState<{ registration: boolean; vehicle_id: boolean } | null>(null);
  const [papers, setPapers] = useState<File[]>([]);
  const [carCheck, setCarCheck] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const { data } = await createClient().from("private_documents").select("doc_type").eq("listing_id", listingId);
    const types = new Set((data as Pick<PrivateDocument, "doc_type">[] | null)?.map((d) => d.doc_type));
    setHave({ registration: types.has("registration"), vehicle_id: types.has("vehicle_id") });
  }, [listingId]);

  useEffect(() => {
    // Async fetch: state is set after the request resolves
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load, status]);

  const upload = async () => {
    setBusy(true);
    setError("");
    try {
      const supabase = createClient();
      for (const f of papers) await uploadPrivateDoc(supabase, userId, f, "registration", listingId);
      for (const f of carCheck) await uploadPrivateDoc(supabase, userId, f, "vehicle_id", listingId);
      setPapers([]);
      setCarCheck([]);
      await load();
      onChanged();
    } catch (err) {
      setError(errorMessage(err, "Upload failed. Please try again."));
    }
    setBusy(false);
  };

  if (status === "verified") {
    return (
      <p className="flex items-center gap-2 text-sm text-brand-700">
        <BadgeCheck className="w-4 h-4" /> Registration papers checked
      </p>
    );
  }

  if (!have) return null;

  // After a rejection the seller may need to send either document again
  const rejected = status === "rejected";
  const askPapers = rejected || !have.registration;
  const askCarCheck = rejected || !have.vehicle_id;

  if (!askPapers && !askCarCheck) {
    return (
      <p className="flex items-center gap-2 text-sm text-stone-600">
        <Clock className="w-4 h-4" /> Papers and car check photo received. Our team will check them.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <p className="flex items-start gap-2 text-sm text-stone-800">
        <FileWarning className="w-4 h-4 mt-0.5 shrink-0 text-amber-600" />
        {rejected
          ? "We could not match your papers to this car. Please upload them again."
          : askPapers && askCarCheck
            ? "Please add your registration certificate and a car check photo so our team can approve your car."
            : askPapers
              ? "Please add your registration certificate so our team can approve your car."
              : "Please add a car check photo so our team can match your papers to this car."}
      </p>
      {askPapers && (
        <div className="border border-stone-200 rounded-lg p-3 space-y-3">
          <RegistrationHelp />
          <DocPicker files={papers} onChange={setPapers} label="Add registration certificate" />
        </div>
      )}
      {askCarCheck && (
        <div className="border border-stone-200 rounded-lg p-3 space-y-3">
          <CarCheckHelp />
          <DocPicker files={carCheck} onChange={setCarCheck} max={2} photosOnly label="Add photo of licence disc or VIN" />
        </div>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
      {papers.length + carCheck.length > 0 && (
        <button
          onClick={upload}
          disabled={busy}
          className="w-full py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold disabled:bg-stone-300"
        >
          {busy ? "Uploading..." : "Upload"}
        </button>
      )}
    </div>
  );
}
