"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Check, Plus, X } from "lucide-react";
import { createClient } from "@/lib/supabase-client";
import { carMakes, errorMessage, namibianTowns } from "@/lib/utils";
import { allParts, partConditionLabels, partGroups } from "@/lib/parts";
import { uploadListingPhotos } from "@/lib/listingPhotos";
import { uploadPrivateDoc } from "@/lib/privateDocs";
import PhotoUploader from "./PhotoUploader";
import DocPicker from "./DocPicker";
import { CarCheckHelp } from "./CarDocumentsHelp";
import { PartsListing } from "@/types";

const inputClass =
  "w-full bg-white border border-stone-300 rounded px-3 py-2.5 text-stone-900 placeholder-stone-400 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-sm";
const labelClass = "block text-sm font-medium text-stone-700 mb-1";
const cardClass = "bg-white border border-stone-200 rounded-lg p-4 sm:p-5 space-y-4";

type Kind = PartsListing["kind"];

function Choice({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: { value: string; label: string; hint?: string }[] }) {
  return (
    <div className="flex gap-2 sm:gap-3">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`flex-1 min-w-0 flex flex-col items-center justify-center px-3 py-3 rounded-lg border text-sm font-medium text-center transition-colors ${
            value === o.value ? "border-brand-600 bg-brand-50 text-brand-700" : "border-stone-200 bg-white text-stone-700 hover:border-stone-300"
          }`}
        >
          {o.label}
          {o.hint && <span className="text-xs font-normal text-stone-500 mt-0.5">{o.hint}</span>}
        </button>
      ))}
    </div>
  );
}

/** Price box: an empty box means "ask for a quote". */
function PriceInput({ value, onChange, placeholder = "Price" }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="relative">
      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-stone-400">N$</span>
      <input
        type="number"
        inputMode="numeric"
        min={0}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`${inputClass} pl-8 py-1.5`}
      />
    </div>
  );
}

export default function PartsForm({ userId, defaultLocation }: { userId: string; defaultLocation?: string | null }) {
  const router = useRouter();
  const [kind, setKind] = useState<Kind | "">("");
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [yearFrom, setYearFrom] = useState("");
  const [yearTo, setYearTo] = useState("");
  const [engine, setEngine] = useState("");
  const [transmission, setTransmission] = useState("");
  const [location, setLocation] = useState(defaultLocation && namibianTowns.includes(defaultLocation) ? defaultLocation : "");
  const [phone, setPhone] = useState("");
  const [description, setDescription] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [carCheck, setCarCheck] = useState<File[]>([]);
  const [confirmed, setConfirmed] = useState(false);
  // Pricing: "quote" (buyers ask) or "prices" (seller adds prices; an empty box still means ask)
  const [pricing, setPricing] = useState<"quote" | "prices">("quote");
  // Stripping car: parts the car still has, with optional prices
  const [picked, setPicked] = useState<Set<string>>(() => new Set(allParts.filter((p) => !p.optional).map((p) => p.key)));
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [extras, setExtras] = useState<{ label: string; price: string }[]>([]);
  const [extraInput, setExtraInput] = useState("");
  // Single part
  const [partKey, setPartKey] = useState("");
  const [partName, setPartName] = useState("");
  const [condition, setCondition] = useState("");
  const [price, setPrice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Start with the phone number on the seller's account
  useEffect(() => {
    createClient()
      .from("profile_contacts")
      .select("phone")
      .eq("user_id", userId)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.phone) setPhone((p) => p || data.phone);
      });
  }, [userId]);

  const stripping = kind === "stripping";
  const currentYear = new Date().getFullYear();

  const toggle = (key: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const setGroup = (keys: string[], on: boolean) =>
    setPicked((prev) => {
      const next = new Set(prev);
      keys.forEach((k) => (on ? next.add(k) : next.delete(k)));
      return next;
    });

  const addExtra = () => {
    const label = extraInput.trim();
    if (label.length < 2) return;
    setExtras((prev) => [...prev, { label: label.slice(0, 60), price: "" }]);
    setExtraInput("");
  };

  const missing: string[] = [];
  if (!kind) missing.push("Choose what you are listing");
  if (kind) {
    if (!make) missing.push("The make");
    if (!model.trim()) missing.push("The model");
    if (stripping && !year) missing.push("The year of the car");
    if (!stripping && !partKey) missing.push("Which part it is");
    if (!stripping && partKey === "other" && partName.trim().length < 2) missing.push("The name of the part");
    if (!stripping && !condition) missing.push("The condition of the part");
    if (stripping && picked.size + extras.length + (extraInput.trim().length >= 2 ? 1 : 0) === 0) missing.push("At least one part the car still has");
    if (photos.length < (stripping ? 2 : 1)) missing.push(stripping ? "At least 2 photos of the car" : "A photo of the part");
    if (stripping && carCheck.length === 0) missing.push("A photo of the licence disc or VIN");
    if (!location) missing.push("Your town");
    if (phone.replace(/\D/g, "").length < 7) missing.push("Your phone number");
    if (!confirmed) missing.push("Tick the confirmation box");
  }

  const toNumber = (v: string) => (v.trim() === "" ? null : Math.max(0, Math.round(Number(v))));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (missing.length || !kind) return;
    setSubmitting(true);
    setError("");
    const supabase = createClient();
    try {
      const { data: listing, error: insertError } = await supabase
        .from("parts_listings")
        .insert({
          seller_id: userId,
          kind,
          make,
          model: model.trim(),
          year_from: stripping ? Number(year) : yearFrom ? Number(yearFrom) : null,
          year_to: stripping ? Number(year) : yearTo ? Number(yearTo) : null,
          engine: stripping ? engine.trim() || null : null,
          transmission: stripping ? transmission || null : null,
          part_condition: stripping ? null : condition,
          description: description.trim() || null,
          location,
          contact_phone: phone.trim(),
        })
        .select()
        .single();
      if (insertError) throw insertError;

      const usePrices = pricing === "prices";
      const items = stripping
        ? [
            ...allParts
              .filter((p) => picked.has(p.key))
              .map((p) => ({ part_key: p.key, label: p.label, price: usePrices ? toNumber(prices[p.key] || "") : null })),
            ...extras.map((x) => ({ part_key: "other", label: x.label, price: usePrices ? toNumber(x.price) : null })),
            // A part typed in the box but not added with the Add button still counts
            ...(extraInput.trim().length >= 2 ? [{ part_key: "other", label: extraInput.trim().slice(0, 60), price: null }] : []),
          ]
        : [
            {
              part_key: partKey,
              label: partKey === "other" ? partName.trim().slice(0, 60) : allParts.find((p) => p.key === partKey)!.label,
              price: usePrices ? toNumber(price) : null,
            },
          ];
      const { error: itemsError } = await supabase
        .from("parts_items")
        .insert(items.map((it, i) => ({ ...it, listing_id: listing.id, position: i })));
      if (itemsError) {
        // Don't leave a listing without parts behind
        await supabase.rpc("close_parts_listing", { p_listing: listing.id });
        throw itemsError;
      }

      const photosFailed = await uploadListingPhotos(supabase, userId, listing.id, photos, 0, "parts_photos");

      let checkFailed = false;
      for (const file of carCheck) {
        try {
          await uploadPrivateDoc(supabase, userId, file, "vehicle_id", null, listing.id);
        } catch (err) {
          console.error("Car check upload error:", err);
          checkFailed = true;
        }
      }

      const q = new URLSearchParams({ new: "1" });
      if (photosFailed) q.set("photos", "failed");
      if (checkFailed) q.set("check", "failed");
      router.push(`/parts/${listing.id}?${q}`);
    } catch (err) {
      console.error("Parts listing error:", err);
      setError(errorMessage(err, "Could not create your listing. Please try again."));
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className={cardClass}>
        <p className="text-sm font-semibold text-stone-900">What are you listing?</p>
        <Choice
          value={kind}
          onChange={(v) => setKind(v as Kind)}
          options={[
            { value: "stripping", label: "A car I'm stripping", hint: "Tick the parts it still has" },
            { value: "part", label: "A single part", hint: "Rims, a bumper, a grille..." },
          ]}
        />
      </div>

      {kind && (
        <>
          <div className={cardClass}>
            <p className="text-sm font-semibold text-stone-900">{stripping ? "The car" : "The part"}</p>

            {!stripping && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className={partKey === "other" ? "" : "sm:col-span-2"}>
                  <label className={labelClass}>Part</label>
                  <select value={partKey} onChange={(e) => setPartKey(e.target.value)} className={inputClass}>
                    <option value="">Choose the part</option>
                    {partGroups.map((g) => (
                      <optgroup key={g.name} label={g.name}>
                        {g.parts.map((p) => (
                          <option key={p.key} value={p.key}>
                            {p.label}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                    <option value="other">Something else</option>
                  </select>
                </div>
                {partKey === "other" && (
                  <div>
                    <label className={labelClass}>Name of the part</label>
                    <input value={partName} onChange={(e) => setPartName(e.target.value)} maxLength={60} placeholder="e.g. Roof rails" className={inputClass} />
                  </div>
                )}
              </div>
            )}

            {!stripping && <p className="text-sm text-stone-600 -mb-1">Which car does it fit?</p>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Make</label>
                <select value={make} onChange={(e) => setMake(e.target.value)} className={inputClass}>
                  <option value="">Select</option>
                  {carMakes.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Model</label>
                <input value={model} onChange={(e) => setModel(e.target.value)} maxLength={60} placeholder="e.g. Polo Vivo" className={inputClass} />
              </div>
            </div>

            {stripping ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={labelClass}>Year</label>
                  <input type="number" inputMode="numeric" min={1950} max={currentYear + 1} value={year} onChange={(e) => setYear(e.target.value)} placeholder="e.g. 2014" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Engine (optional)</label>
                  <input value={engine} onChange={(e) => setEngine(e.target.value)} maxLength={40} placeholder="e.g. 1.4 petrol" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Gearbox (optional)</label>
                  <select value={transmission} onChange={(e) => setTransmission(e.target.value)} className={inputClass}>
                    <option value="">Select</option>
                    <option value="manual">Manual</option>
                    <option value="automatic">Automatic</option>
                  </select>
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>From year (optional)</label>
                    <input type="number" inputMode="numeric" min={1950} max={currentYear + 1} value={yearFrom} onChange={(e) => setYearFrom(e.target.value)} placeholder="e.g. 2016" className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>To year (optional)</label>
                    <input type="number" inputMode="numeric" min={1950} max={currentYear + 1} value={yearTo} onChange={(e) => setYearTo(e.target.value)} placeholder="e.g. 2022" className={inputClass} />
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Condition</label>
                  <select value={condition} onChange={(e) => setCondition(e.target.value)} className={inputClass}>
                    <option value="">Select</option>
                    {Object.entries(partConditionLabels).map(([v, label]) => (
                      <option key={v} value={v}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}
          </div>

          <div className={cardClass}>
            <p className="text-sm font-semibold text-stone-900">Price</p>
            <Choice
              value={pricing}
              onChange={(v) => setPricing(v as "quote" | "prices")}
              options={[
                { value: "quote", label: "Ask for a quote", hint: "Buyers call or WhatsApp you" },
                { value: "prices", label: stripping ? "Add prices" : "Add a price", hint: stripping ? "Per part. Leave any empty" : "Shown on the listing" },
              ]}
            />
            {!stripping && pricing === "prices" && (
              <div className="max-w-[12rem]">
                <PriceInput value={price} onChange={setPrice} />
              </div>
            )}
          </div>

          {stripping && (
            <div className={cardClass}>
              <div>
                <p className="text-sm font-semibold text-stone-900">Parts the car still has</p>
                <p className="text-xs text-stone-500 mt-0.5">
                  Untick anything that&apos;s already gone. After you list, tap a part to mark it gone when you sell it.
                </p>
              </div>
              {partGroups.map((g) => {
                const keys = g.parts.map((p) => p.key);
                const allOn = keys.every((k) => picked.has(k));
                return (
                  <div key={g.name}>
                    <div className="flex items-center justify-between mb-1.5">
                      <p className="text-xs font-semibold text-stone-500 uppercase tracking-wide">{g.name}</p>
                      <button type="button" onClick={() => setGroup(keys, !allOn)} className="text-xs font-medium text-brand-600">
                        {allOn ? "Untick all" : "Tick all"}
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      {g.parts.map((p) => {
                        const on = picked.has(p.key);
                        return (
                          <div key={p.key} className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => toggle(p.key)}
                              aria-pressed={on}
                              className={`flex-1 min-w-0 flex items-center gap-2 px-3 py-2 rounded-lg border text-sm text-left transition-colors ${
                                on ? "border-brand-600 bg-brand-50 text-brand-800" : "border-stone-200 bg-white text-stone-500"
                              }`}
                            >
                              <span className={`w-4 h-4 shrink-0 rounded border flex items-center justify-center ${on ? "bg-brand-600 border-brand-600" : "border-stone-300"}`}>
                                {on && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                              </span>
                              <span className="truncate">{p.label}</span>
                            </button>
                            {on && pricing === "prices" && (
                              <div className="w-28 shrink-0">
                                <PriceInput value={prices[p.key] || ""} onChange={(v) => setPrices((prev) => ({ ...prev, [p.key]: v }))} placeholder="Quote" />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              <div>
                <p className="text-xs font-semibold text-stone-500 uppercase tracking-wide mb-1.5">Other parts</p>
                <div className="space-y-1.5">
                  {extras.map((x, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <div className="flex-1 min-w-0 flex items-center gap-2 px-3 py-2 rounded-lg border border-brand-600 bg-brand-50 text-brand-800 text-sm">
                        <span className="truncate flex-1">{x.label}</span>
                        <button type="button" onClick={() => setExtras((prev) => prev.filter((_, j) => j !== i))} aria-label={`Remove ${x.label}`} className="-m-1 p-1 text-stone-400 hover:text-red-600">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      {pricing === "prices" && (
                        <div className="w-28 shrink-0">
                          <PriceInput
                            value={x.price}
                            onChange={(v) => setExtras((prev) => prev.map((e, j) => (j === i ? { ...e, price: v } : e)))}
                            placeholder="Quote"
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 mt-1.5">
                  <input
                    value={extraInput}
                    onChange={(e) => setExtraInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addExtra();
                      }
                    }}
                    maxLength={60}
                    placeholder="e.g. Roof rails"
                    className={inputClass}
                  />
                  <button type="button" onClick={addExtra} className="shrink-0 inline-flex items-center gap-1 px-3 rounded border border-stone-300 text-sm font-medium text-stone-700 hover:bg-stone-50">
                    <Plus className="w-4 h-4" />
                    Add
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className={cardClass}>
            <div>
              <p className="text-sm font-semibold text-stone-900">Photos</p>
              <p className="text-xs text-stone-500 mt-0.5">
                {stripping ? "Show the whole car from a few sides, and the engine if you have it." : "Clear photos of the part, from more than one side."}
              </p>
            </div>
            <PhotoUploader photos={photos} onPhotosChange={setPhotos} minimum={stripping ? 2 : 1} max={stripping ? 10 : 6} />
            <div>
              <label className={labelClass}>Description (optional)</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                maxLength={2000}
                placeholder={stripping ? "e.g. Engine runs, gearbox good. Front was hit, so no front bumper." : "e.g. Set of 4 original 17-inch rims, no cracks."}
                className={`${inputClass} resize-none`}
              />
            </div>
          </div>

          {stripping && (
            <div className={cardClass}>
              <CarCheckHelp title="Car check photo" />
              <p className="text-xs text-stone-500 -mt-1">
                Thieves strip stolen cars for parts, so we check every stripping car before it goes live.
              </p>
              <DocPicker files={carCheck} onChange={setCarCheck} max={2} photosOnly label="Add photo of licence disc or VIN" />
            </div>
          )}

          <div className={cardClass}>
            <p className="text-sm font-semibold text-stone-900">How buyers contact you</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Phone / WhatsApp</label>
                <input type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} placeholder="081 234 5678" className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Town</label>
                <select value={location} onChange={(e) => setLocation(e.target.value)} className={inputClass}>
                  <option value="">Select</option>
                  {namibianTowns.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <p className="text-xs text-stone-700 bg-stone-50 border border-stone-200 border-l-4 border-l-amber-500 rounded-lg px-3 py-2">
              This number is shown on your parts listing, so buyers can WhatsApp or call you directly. (Your car listings
              keep your number private.)
            </p>
          </div>

          <label className="flex items-start gap-2.5 text-sm text-stone-700 cursor-pointer bg-white border border-stone-200 rounded-lg p-3">
            <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="mt-0.5 w-4 h-4 shrink-0 accent-brand-600" />
            <span>
              I confirm that {stripping ? "I own this car or am allowed to strip it, and that it is not stolen" : "this part is mine to sell and is not stolen"}, and
              that the details are true. I agree to the{" "}
              <Link href="/terms" target="_blank" className="text-brand-600 underline">
                Terms of Use
              </Link>
              .
            </span>
          </label>

          {error && <div className="bg-red-50 border border-red-200 text-red-600 p-3 rounded-lg text-sm">{error}</div>}

          {missing.length > 0 && (
            <ul className="text-xs text-stone-500 list-disc pl-4 space-y-0.5">
              <li className="list-none -ml-4">Still needed:</li>
              {missing.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          )}

          <button
            type="submit"
            disabled={submitting || missing.length > 0}
            className="w-full bg-brand-600 hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-lg text-sm transition-colors"
          >
            {submitting ? "Listing..." : stripping ? "Send for approval" : "List my part"}
          </button>
          <p className="text-xs text-stone-500 text-center">
            {stripping ? "We check stripping cars before they go live, usually within 24 hours." : "Your part goes live straight away."} Listing is free.
          </p>
        </>
      )}
    </form>
  );
}
