"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase-client";
import {
  bodyTypeLabels,
  carMakes,
  errorMessage,
  hasProblemReport,
  namibianTowns,
  natisLabels,
  needsWriteoffStatus,
  writeoffLabels,
} from "@/lib/utils";
import { BodyType, EditableListingField, Listing, NatisStatus, SwapTopup, WriteoffStatus } from "@/types";
import SwapFields, { swapPayload } from "@/components/SwapFields";

const inputClass =
  "w-full bg-white border border-stone-300 rounded px-3 py-2.5 text-stone-900 placeholder-stone-400 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-sm disabled:bg-stone-100 disabled:text-stone-500";
const labelClass = "block text-sm font-medium text-stone-700 mb-1";

type Values = Record<EditableListingField, string>;

export type EditResult = "edit_sent" | "saved" | "resubmitted";

const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));

function toValues(l: Listing): Values {
  return {
    make: l.make,
    model: l.model,
    year: str(l.year),
    mileage: str(l.mileage),
    color: l.color,
    transmission: l.transmission,
    fuel_type: l.fuel_type,
    condition: l.condition,
    vehicle_status: l.vehicle_status,
    natis_status: str(l.natis_status),
    writeoff_status: str(l.writeoff_status),
    damage_type: str(l.damage_type),
    is_drivable: l.is_drivable === null ? "" : l.is_drivable ? "yes" : "no",
    damage_description: str(l.damage_description),
    known_issues: str(l.known_issues),
    description: str(l.description),
    asking_price: str(l.asking_price),
    market_value: str(l.market_value),
    location: l.location,
    open_to_swap: l.open_to_swap ? "yes" : "",
    swap_wants: str(l.swap_wants),
    swap_topup: str(l.swap_topup),
    body_type: str(l.body_type),
  };
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-4">
      <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider">{title}</p>
      {children}
    </div>
  );
}

function Select({
  value,
  onChange,
  options,
  placeholder = "Select",
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
}) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={`${inputClass} cursor-pointer`}>
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

/**
 * Edit a listing. Live listings send a request that an admin must approve;
 * listings still under review (pending / rejected) are changed directly.
 * With `admin`, every change is saved straight away and the status is left alone.
 */
export default function EditListingForm({
  listing,
  onDone,
  admin = false,
}: {
  listing: Listing;
  onDone: (result: EditResult) => void;
  admin?: boolean;
}) {
  const [v, setV] = useState<Values>(() => toValues(listing));
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const live = listing.status === "active" && !admin;
  const priceLocked = listing.sale_type === "auction" && listing.bid_count > 0;
  const set = (field: EditableListingField) => (value: string) => setV((prev) => ({ ...prev, [field]: value }));

  const vs = v.vehicle_status as Listing["vehicle_status"];
  const damaged = vs === "accident_damaged";
  const problem = hasProblemReport(vs);
  const askWriteoff = needsWriteoffStatus(vs);
  // Swaps go with offers only (an auction is won by the highest cash bid)
  const canSwap = listing.sale_type === "offers";
  const swap = { open_to_swap: v.open_to_swap === "yes", swap_wants: v.swap_wants, swap_topup: v.swap_topup as SwapTopup | "" };
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 35 }, (_, i) => String(currentYear - i));
  if (!years.includes(v.year) && v.year) years.push(v.year);

  const missing = (() => {
    if (!v.make || !v.model.trim() || !v.year) return "Make, model and year are required.";
    if (!v.mileage || !v.color.trim() || !v.transmission || !v.fuel_type || !v.condition) return "Please fill in all the specs.";
    if (!v.vehicle_status || !v.natis_status) return "Please choose the car's condition and NaTIS status.";
    if (askWriteoff && !v.writeoff_status) return "Please say whether the car was written off.";
    if (damaged && !v.damage_type) return "Please choose the type of damage.";
    if (problem && (!v.is_drivable || !v.damage_description.trim())) return "Please say if the car drives and describe the problem.";
    if (!(Number(v.asking_price) > 0)) return "Please enter a price.";
    if (v.market_value && !(Number(v.market_value) > 0)) return "Market value must be a number.";
    if (!v.location) return "Please choose where the car is.";
    if (canSwap && swap.open_to_swap && !swap.swap_topup) return "Please choose how the swap top-up works.";
    return "";
  })();

  const payload = () => ({
    make: v.make,
    model: v.model.trim(),
    year: parseInt(v.year),
    mileage: parseInt(v.mileage),
    color: v.color.trim(),
    transmission: v.transmission,
    fuel_type: v.fuel_type,
    condition: v.condition,
    vehicle_status: v.vehicle_status,
    natis_status: v.natis_status,
    writeoff_status: askWriteoff ? v.writeoff_status : null,
    damage_type: damaged ? v.damage_type : null,
    is_drivable: problem ? v.is_drivable === "yes" : null,
    damage_description: problem ? v.damage_description.trim() : null,
    known_issues: v.known_issues.trim() || null,
    description: v.description.trim() || null,
    asking_price: Number(v.asking_price),
    market_value: v.market_value ? Number(v.market_value) : null,
    location: v.location,
    body_type: v.body_type || null,
    ...(canSwap ? swapPayload(swap) : {}),
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (missing) {
      setError(missing);
      return;
    }
    setSaving(true);
    setError("");
    const supabase = createClient();
    const changes = payload();
    if (priceLocked) delete (changes as Partial<typeof changes>).asking_price;

    if (live) {
      const { error: rpcError } = await supabase.rpc("request_listing_edit", {
        p_listing_id: listing.id,
        p_changes: changes,
        p_note: note.trim() || null,
      });
      if (rpcError) {
        setError(errorMessage(rpcError));
        setSaving(false);
        return;
      }
      onDone("edit_sent");
      return;
    }

    // Not live yet (or an admin is editing): save straight away. A seller's rejected listing goes back into the review queue.
    const resubmit = listing.status === "rejected" && !admin;
    const { error: updateError } = await supabase
      .from("listings")
      .update(resubmit ? { ...changes, status: "pending" } : changes)
      .eq("id", listing.id);
    if (updateError) {
      setError(errorMessage(updateError));
      setSaving(false);
      return;
    }
    onDone(resubmit ? "resubmitted" : "saved");
  };

  return (
    <form onSubmit={submit} className="bg-white border border-stone-200 rounded-lg p-4 sm:p-5 md:p-7 space-y-8">
      <div
        className={`text-sm rounded-lg px-4 py-3 border ${
          live ? "bg-stone-50 border-stone-200 border-l-4 border-l-amber-500 text-stone-800" : "bg-stone-50 border-stone-200 text-stone-700"
        }`}
      >
        {admin
          ? listing.status === "active"
            ? "Admin edit: changes go live on the listing straight away. The seller isn't notified, so let them know if it matters."
            : "Admin edit: changes are saved straight away. The listing keeps its current status, approve it as usual afterwards."
          : live
          ? "Your listing is live. Changes are checked by our team before buyers see them. Until then, buyers see the current listing."
          : listing.status === "rejected"
            ? "Fix the details below and save. Your listing goes back to our team for approval."
            : "Your listing is still waiting for approval, so changes are saved straight away."}
      </div>

      <Section title="Vehicle">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Make</label>
            <Select value={v.make} onChange={set("make")} options={carMakes.map((m) => ({ value: m, label: m }))} />
          </div>
          <div>
            <label className={labelClass}>Model</label>
            <input value={v.model} onChange={(e) => set("model")(e.target.value)} className={inputClass} autoComplete="off" />
          </div>
          <div>
            <label className={labelClass}>Year</label>
            <Select value={v.year} onChange={set("year")} options={years.map((y) => ({ value: y, label: y }))} />
          </div>
          <div>
            <label className={labelClass}>Body type</label>
            <Select
              value={v.body_type}
              onChange={set("body_type")}
              options={(Object.keys(bodyTypeLabels) as BodyType[]).map((b) => ({ value: b, label: bodyTypeLabels[b] }))}
            />
          </div>
        </div>
      </Section>

      <Section title="Specs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Mileage (km)</label>
            <input
              inputMode="numeric"
              value={v.mileage}
              onChange={(e) => set("mileage")(e.target.value.replace(/\D/g, ""))}
              className={inputClass}
              autoComplete="off"
            />
          </div>
          <div>
            <label className={labelClass}>Color</label>
            <input value={v.color} onChange={(e) => set("color")(e.target.value)} className={inputClass} autoComplete="off" />
          </div>
          <div>
            <label className={labelClass}>Transmission</label>
            <Select
              value={v.transmission}
              onChange={set("transmission")}
              options={[
                { value: "manual", label: "Manual" },
                { value: "automatic", label: "Automatic" },
              ]}
            />
          </div>
          <div>
            <label className={labelClass}>Fuel type</label>
            <Select
              value={v.fuel_type}
              onChange={set("fuel_type")}
              options={[
                { value: "petrol", label: "Petrol" },
                { value: "diesel", label: "Diesel" },
              ]}
            />
          </div>
          <div>
            <label className={labelClass}>Overall condition</label>
            <Select
              value={v.condition}
              onChange={set("condition")}
              options={["excellent", "good", "fair", "poor"].map((c) => ({ value: c, label: c[0].toUpperCase() + c.slice(1) }))}
            />
          </div>
        </div>
      </Section>

      <Section title="Condition & papers">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Condition of the car</label>
            <Select
              value={v.vehicle_status}
              onChange={set("vehicle_status")}
              options={[
                { value: "used", label: "Runs fine (no major problems)" },
                { value: "mechanical", label: "Mechanical issues / breakdown" },
                { value: "accident_damaged", label: "Accident damaged" },
              ]}
            />
          </div>
          <div>
            <label className={labelClass}>NaTIS registration status</label>
            <Select
              value={v.natis_status}
              onChange={set("natis_status")}
              options={(Object.keys(natisLabels) as NatisStatus[]).map((n) => ({ value: n, label: natisLabels[n].label }))}
            />
          </div>
          {askWriteoff && (
            <div>
              <label className={labelClass}>Insurance write-off</label>
              <Select
                value={v.writeoff_status}
                onChange={set("writeoff_status")}
                options={(Object.keys(writeoffLabels) as WriteoffStatus[]).map((w) => ({ value: w, label: writeoffLabels[w].label }))}
              />
            </div>
          )}
          {damaged && (
            <div>
              <label className={labelClass}>Type of damage</label>
              <Select
                value={v.damage_type}
                onChange={set("damage_type")}
                options={[
                  { value: "front", label: "Front collision" },
                  { value: "rear", label: "Rear collision" },
                  { value: "side", label: "Side impact" },
                  { value: "rollover", label: "Rollover" },
                  { value: "flood", label: "Flood damage" },
                  { value: "fire", label: "Fire damage" },
                  { value: "hail", label: "Hail damage" },
                  { value: "multiple", label: "Multiple / extensive" },
                ]}
              />
            </div>
          )}
          {problem && (
            <div>
              <label className={labelClass}>Is the car drivable?</label>
              <Select
                value={v.is_drivable}
                onChange={set("is_drivable")}
                options={[
                  { value: "yes", label: "Yes" },
                  { value: "no", label: "No" },
                ]}
              />
            </div>
          )}
        </div>
        {problem && (
          <div>
            <label className={labelClass}>{damaged ? "Describe the damage" : "Describe the problem"}</label>
            <textarea
              value={v.damage_description}
              onChange={(e) => set("damage_description")(e.target.value)}
              rows={3}
              className={`${inputClass} resize-none`}
            />
          </div>
        )}
        <div>
          <label className={labelClass}>
            Known issues <span className="text-stone-400 font-normal">(optional)</span>
          </label>
          <textarea
            value={v.known_issues}
            onChange={(e) => set("known_issues")(e.target.value)}
            rows={3}
            className={`${inputClass} resize-none`}
          />
        </div>
        <div>
          <label className={labelClass}>
            Description <span className="text-stone-400 font-normal">(optional)</span>
          </label>
          <textarea
            value={v.description}
            onChange={(e) => set("description")(e.target.value)}
            rows={4}
            className={`${inputClass} resize-none`}
          />
        </div>
      </Section>

      <Section title="Price & location">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>{listing.sale_type === "auction" ? "Starting price (NAD)" : "Price (NAD)"}</label>
            <input
              inputMode="numeric"
              value={v.asking_price}
              disabled={priceLocked}
              onChange={(e) => set("asking_price")(e.target.value.replace(/\D/g, ""))}
              className={inputClass}
              autoComplete="off"
            />
            {priceLocked && <p className="mt-1 text-xs text-stone-500">The starting price can&apos;t change once bids are placed.</p>}
          </div>
          <div>
            <label className={labelClass}>
              Normal market value <span className="text-stone-400 font-normal">(optional)</span>
            </label>
            <input
              inputMode="numeric"
              value={v.market_value}
              onChange={(e) => set("market_value")(e.target.value.replace(/\D/g, ""))}
              className={inputClass}
              autoComplete="off"
            />
          </div>
          <div>
            <label className={labelClass}>Where is the car?</label>
            <Select value={v.location} onChange={set("location")} options={namibianTowns.map((t) => ({ value: t, label: t }))} />
          </div>
        </div>
        {canSwap && (
          <SwapFields
            value={swap}
            onChange={(n) =>
              setV((prev) => ({ ...prev, open_to_swap: n.open_to_swap ? "yes" : "", swap_wants: n.swap_wants, swap_topup: n.swap_topup }))
            }
          />
        )}
        <p className="text-xs text-stone-500">
          {!admin && !live
            ? "To add photos or registration papers, go back to your listing and use the options under \"Your listing\". To change how the car is sold (offers or auction), contact our team."
            : "To change photos or how the car is sold (offers or auction), contact our team."}
        </p>
      </Section>

      {live && (
        <div>
          <label className={labelClass}>
            Note for our team <span className="text-stone-400 font-normal">(optional)</span>
          </label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            maxLength={1000}
            placeholder="e.g. Lowered the price, fixed the mileage typo"
            className={`${inputClass} resize-none`}
          />
        </div>
      )}

      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2.5 rounded text-sm">{error}</div>}

      <div className="flex justify-end pt-2 border-t border-stone-100">
        <button
          type="submit"
          disabled={saving}
          className="mt-4 px-5 py-2.5 rounded bg-brand-600 hover:bg-brand-700 text-white font-medium disabled:bg-stone-200 disabled:text-stone-400 text-sm"
        >
          {saving ? "Saving..." : admin ? "Save changes" : live ? "Send changes for approval" : listing.status === "rejected" ? "Save & resubmit" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
