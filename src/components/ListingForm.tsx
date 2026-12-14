"use client";

import { useEffect, useState } from "react";
import { clearDraft, loadDraft, saveDraftFiles, saveDraftText } from "@/lib/listingDraft";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase-client";
import { carMakes, errorMessage, formatCurrency, namibianTowns } from "@/lib/utils";
import PhotoUploader from "./PhotoUploader";
import DocPicker from "./DocPicker";
import { CarCheckHelp, RegistrationHelp } from "./CarDocumentsHelp";
import { uploadPrivateDoc } from "@/lib/privateDocs";
import { uploadListingPhotos } from "@/lib/listingPhotos";
import Link from "next/link";
import { bodyTypeLabels, natisLabels, needsWriteoffStatus, writeoffLabels } from "@/lib/utils";
import { BodyType, Listing, NatisStatus, WriteoffStatus } from "@/types";
import { trackPixel } from "@/lib/metaPixel";
import SwapFields, { SwapValues, swapPayload } from "@/components/SwapFields";

interface FormData {
  make: string;
  model: string;
  body_type: string;
  year: string;
  mileage: string;
  color: string;
  transmission: string;
  fuel_type: string;
  condition: string;
  vehicle_status: string;
  damage_type: string;
  writeoff_status: string;
  natis_status: string;
  has_papers: string;
  is_drivable: string;
  damage_description: string;
  known_issues: string;
  description: string;
  asking_price: string;
  market_value: string;
  sale_type: string;
  auction_days: string;
  location: string;
}

const inputClass =
  "w-full bg-white border border-stone-300 rounded px-3 py-2.5 text-stone-900 placeholder-stone-400 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-sm";
const selectClass =
  "w-full bg-white border border-stone-300 rounded px-3 py-2.5 text-stone-900 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-sm appearance-none cursor-pointer";
const labelClass = "block text-sm font-medium text-stone-700 mb-1";

const stepTitles = ["Vehicle info", "Specs", "Condition & damage", "Photos & description", "Papers & car check", "Price & how to sell"];
const TOTAL_STEPS = 6;

function emptyForm(defaultLocation?: string | null): FormData {
  return {
    make: "",
    model: "",
    body_type: "",
    year: "",
    mileage: "",
    color: "",
    transmission: "",
    fuel_type: "",
    condition: "",
    vehicle_status: "",
    damage_type: "",
    writeoff_status: "",
    natis_status: "",
    has_papers: "",
    is_drivable: "",
    damage_description: "",
    known_issues: "",
    description: "",
    asking_price: "",
    market_value: "",
    sale_type: "offers",
    auction_days: "7",
    location: defaultLocation && namibianTowns.includes(defaultLocation) ? defaultLocation : "",
  };
}

const emptySwap: SwapValues = { open_to_swap: false, swap_wants: "", swap_topup: "" };

/** Worth restoring: the seller had started filling in the form. */
function hasContent(f: Partial<FormData> | undefined, photos: File[]) {
  return !!(f && (f.make || f.model || f.year || f.mileage || f.vehicle_status || f.asking_price)) || photos.length > 0;
}

type StepValues = {
  formData: FormData;
  swap: SwapValues;
  photos: File[];
  papers: File[];
  carCheck: File[];
  ownerConfirmed: boolean;
};

/** Whether everything a step asks for is filled in. */
function stepComplete(s: number, { formData, swap, photos, papers, carCheck, ownerConfirmed }: StepValues) {
  const damaged = formData.vehicle_status === "accident_damaged";
  const mechanical = formData.vehicle_status === "mechanical";
  const scrap = formData.vehicle_status === "end_of_life";
  const askWriteoff = needsWriteoffStatus(formData.vehicle_status as Listing["vehicle_status"] | "");
  const price = Number(formData.asking_price);
  const market = Number(formData.market_value);
  const canSwap = !scrap && formData.sale_type === "offers";
  switch (s) {
    case 1:
      return !!(formData.make && formData.model && formData.body_type && formData.year);
    case 2:
      return !!(formData.mileage && formData.color && formData.transmission && formData.fuel_type && formData.condition);
    case 3:
      if (!formData.vehicle_status || !formData.natis_status) return false;
      if (askWriteoff && !formData.writeoff_status) return false;
      if (damaged) return !!(formData.damage_type && formData.is_drivable && formData.damage_description.trim());
      if (mechanical) return !!(formData.is_drivable && formData.damage_description.trim());
      if (scrap) return !!(formData.is_drivable && formData.has_papers && formData.damage_description.trim());
      return true;
    case 4:
      return photos.length >= (scrap ? 1 : 3);
    case 5:
      // Every car needs a car check photo (licence disc or VIN), to match the papers to the car.
      // Scrap cars without papers can still be submitted; our team decides.
      if (!ownerConfirmed || carCheck.length === 0) return false;
      if (scrap && formData.has_papers === "no") return true;
      return papers.length > 0;
    case 6:
      if (canSwap && swap.open_to_swap && !swap.swap_topup) return false;
      return price > 0 && !!formData.location && (!formData.market_value || market > 0);
    default:
      return false;
  }
}

function SelectWrapper({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative">
      {children}
      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
        <svg className="h-4 w-4 text-stone-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </div>
    </div>
  );
}

function ChoiceGroup({
  name,
  value,
  options,
  onChange,
}: {
  name: string;
  value: string;
  options: { value: string; label: string; hint?: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex gap-2 sm:gap-3 mt-1">
      {options.map((o) => (
        <label
          key={o.value}
          className={`flex-1 min-w-0 flex flex-col items-center justify-center px-3 sm:px-4 py-3 rounded-lg border cursor-pointer transition-colors text-sm font-medium text-center ${
            value === o.value
              ? "border-brand-600 bg-brand-50 text-brand-700"
              : "border-stone-200 bg-white text-stone-700 hover:border-stone-300"
          }`}
        >
          <input
            type="radio"
            name={name}
            value={o.value}
            checked={value === o.value}
            onChange={(e) => onChange(e.target.value)}
            className="hidden"
          />
          {o.label}
          {o.hint && <span className="text-xs font-normal text-stone-500 mt-0.5">{o.hint}</span>}
        </label>
      ))}
    </div>
  );
}

export default function ListingForm({ userId, defaultLocation }: { userId: string; defaultLocation?: string | null }) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState<FormData>(() => emptyForm(defaultLocation));
  const [swap, setSwap] = useState<SwapValues>(emptySwap);
  const [photos, setPhotos] = useState<File[]>([]);
  const [papers, setPapers] = useState<File[]>([]);
  const [carCheck, setCarCheck] = useState<File[]>([]);
  const [ownerConfirmed, setOwnerConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  // Draft: nothing is saved until the old draft (if any) has been read, so it isn't overwritten
  const [draftReady, setDraftReady] = useState(false);
  const [restored, setRestored] = useState(false);

  useEffect(() => {
    let alive = true;
    loadDraft<FormData, SwapValues>(userId).then((d) => {
      if (!alive) return;
      if (d && hasContent(d.formData, d.photos)) {
        const values = { formData: { ...emptyForm(defaultLocation), ...d.formData }, swap: { ...emptySwap, ...d.swap }, photos: d.photos, papers: d.papers, carCheck: d.carCheck, ownerConfirmed: !!d.ownerConfirmed };
        setFormData(values.formData);
        setSwap(values.swap);
        setPhotos(values.photos);
        setPapers(values.papers);
        setCarCheck(values.carCheck);
        setOwnerConfirmed(values.ownerConfirmed);
        // Go back to the saved step, or to the first earlier step that is no longer complete
        // (for example when the browser could not keep the photos)
        let resume = 1;
        while (resume < Math.min(d.step, TOTAL_STEPS) && stepComplete(resume, values)) resume++;
        setStep(resume);
        setRestored(true);
      }
      setDraftReady(true);
    });
    return () => {
      alive = false;
    };
  }, [userId, defaultLocation]);

  useEffect(() => {
    if (draftReady) saveDraftText(userId, { step, formData, swap, ownerConfirmed });
  }, [draftReady, userId, step, formData, swap, ownerConfirmed]);

  useEffect(() => {
    if (draftReady) saveDraftFiles(userId, { photos, papers, carCheck });
  }, [draftReady, userId, photos, papers, carCheck]);

  const startAgain = () => {
    clearDraft(userId);
    setFormData(emptyForm(defaultLocation));
    setSwap(emptySwap);
    setPhotos([]);
    setPapers([]);
    setCarCheck([]);
    setOwnerConfirmed(false);
    setStep(1);
    setRestored(false);
    setError("");
  };

  const updateField = (field: keyof FormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const damaged = formData.vehicle_status === "accident_damaged";
  const mechanical = formData.vehicle_status === "mechanical";
  // End of life / scrap: a private lead for the NamBuyer team, never published to buyers
  const scrap = formData.vehicle_status === "end_of_life";
  // These all need "drivable?" and a description
  const problem = damaged || mechanical || scrap;
  // Accident-damaged and rebuilt cars must say whether the insurer wrote them off
  const askWriteoff = needsWriteoffStatus(formData.vehicle_status as Listing["vehicle_status"] | "");
  const price = Number(formData.asking_price);
  const market = Number(formData.market_value);
  // Swaps only make sense with offers (an auction is decided by the highest cash bid)
  const canSwap = !scrap && formData.sale_type === "offers";

  const canContinue = () => stepComplete(step, { formData, swap, photos, papers, carCheck, ownerConfirmed });

  const handleSubmit = async () => {
    if (!canContinue()) return;
    setSubmitting(true);
    setError("");

    try {
      const supabase = createClient();

      const { data: listing, error: insertError } = await supabase
        .from("listings")
        .insert({
          seller_id: userId,
          make: formData.make,
          model: formData.model,
          body_type: formData.body_type,
          year: parseInt(formData.year),
          mileage: parseInt(formData.mileage),
          color: formData.color,
          transmission: formData.transmission,
          fuel_type: formData.fuel_type,
          condition: formData.condition,
          vehicle_status: formData.vehicle_status,
          damage_type: damaged ? formData.damage_type : null,
          writeoff_status: askWriteoff ? formData.writeoff_status : null,
          natis_status: formData.natis_status,
          is_drivable: problem ? formData.is_drivable === "yes" : null,
          damage_description: problem ? formData.damage_description.trim() : null,
          known_issues: formData.known_issues || null,
          description: formData.description || null,
          location: formData.location,
          asking_price: price,
          market_value: !scrap && formData.market_value ? market : null,
          sale_type: scrap ? "offers" : formData.sale_type,
          auction_days: !scrap && formData.sale_type === "auction" ? Number(formData.auction_days) : null,
          has_papers: scrap ? formData.has_papers === "yes" : null,
          ...swapPayload(canSwap ? swap : { ...swap, open_to_swap: false }),
          ownership_declared_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (insertError) throw insertError;
      // The listing exists now: drop the draft so it can't be submitted twice
      clearDraft(userId);

      const photosFailed = await uploadListingPhotos(supabase, userId, listing.id, photos);

      // Registration papers and the car check photo go to the private bucket (admins only)
      let papersFailed = false;
      const docs = [
        ...papers.map((file) => ({ file, type: "registration" as const })),
        ...carCheck.map((file) => ({ file, type: "vehicle_id" as const })),
      ];
      for (const { file, type } of docs) {
        try {
          await uploadPrivateDoc(supabase, userId, file, type, listing.id);
        } catch (err) {
          console.error("Papers upload error:", err);
          papersFailed = true;
        }
      }

      // A submitted listing is the result the seller ads are optimised for.
      trackPixel("Lead", { content_name: "listing", content_category: scrap ? "scrap" : formData.vehicle_status });

      // If anything didn't upload, send the seller to the listing, where they can add it again
      if (photosFailed || papersFailed) {
        const q = new URLSearchParams();
        if (photosFailed) q.set("photos", "failed");
        if (papersFailed) q.set("papers", "failed");
        router.push(`/cars/${listing.id}?${q}`);
      } else {
        router.push(scrap ? "/account?listed=scrap" : "/account?listed=1");
      }
    } catch (err) {
      console.error("Listing error:", err);
      setError(errorMessage(err, "Could not create your listing. Please try again."));
      setSubmitting(false);
    }
  };

  const currentYear = new Date().getFullYear();

  return (
    <div className="bg-white border border-stone-200 rounded-lg p-4 sm:p-5 md:p-7">
      <div className="flex items-center justify-between gap-3 mb-5 sm:mb-6">
        <div className="min-w-0">
          <p className="text-xs text-stone-400">
            Step {step} of {TOTAL_STEPS}
          </p>
          <p className="text-sm font-semibold text-stone-900 mt-0.5">{stepTitles[step - 1]}</p>
        </div>
        <div className="flex gap-1 shrink-0">
          {Array.from({ length: TOTAL_STEPS }, (_, i) => i + 1).map((s) => (
            <div key={s} className={`w-2 h-2 rounded-full ${step >= s ? "bg-brand-600" : "bg-stone-200"}`} />
          ))}
        </div>
      </div>

      {restored && (
        <div className="flex items-center justify-between gap-3 bg-stone-50 border border-stone-200 border-l-4 border-l-brand-600 rounded px-3 py-2.5 mb-5 text-sm text-stone-700">
          <span>We kept what you filled in last time.</span>
          <button type="button" onClick={startAgain} className="shrink-0 py-1 font-semibold text-ink underline underline-offset-4">
            Start again
          </button>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2.5 rounded mb-5 text-sm">{error}</div>
      )}

      {step === 1 && (
        <div className="space-y-5">
          <div>
            <label className={labelClass}>Make</label>
            <SelectWrapper>
              <select value={formData.make} onChange={(e) => updateField("make", e.target.value)} className={selectClass}>
                <option value="">Select make</option>
                {carMakes.map((make) => (
                  <option key={make} value={make}>
                    {make}
                  </option>
                ))}
              </select>
            </SelectWrapper>
          </div>

          <div>
            <label className={labelClass}>Model</label>
            <input
              type="text"
              autoComplete="off"
              value={formData.model}
              onChange={(e) => updateField("model", e.target.value)}
              placeholder="e.g. Hilux, Polo, X5"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Body type</label>
            <SelectWrapper>
              <select value={formData.body_type} onChange={(e) => updateField("body_type", e.target.value)} className={selectClass}>
                <option value="">Select body type</option>
                {(Object.keys(bodyTypeLabels) as BodyType[]).map((b) => (
                  <option key={b} value={b}>
                    {bodyTypeLabels[b]}
                  </option>
                ))}
              </select>
            </SelectWrapper>
          </div>

          <div>
            <label className={labelClass}>Year</label>
            <SelectWrapper>
              <select value={formData.year} onChange={(e) => updateField("year", e.target.value)} className={selectClass}>
                <option value="">Select year</option>
                {Array.from({ length: 35 }, (_, i) => currentYear - i).map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </SelectWrapper>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className={labelClass}>Mileage (km)</label>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="off"
                value={formData.mileage}
                onChange={(e) => updateField("mileage", e.target.value.replace(/\D/g, ""))}
                placeholder="e.g. 85000"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Color</label>
              <input
                type="text"
                autoComplete="off"
                value={formData.color}
                onChange={(e) => updateField("color", e.target.value)}
                placeholder="e.g. White, Silver"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Transmission</label>
            <SelectWrapper>
              <select
                value={formData.transmission}
                onChange={(e) => updateField("transmission", e.target.value)}
                className={selectClass}
              >
                <option value="">Select</option>
                <option value="manual">Manual</option>
                <option value="automatic">Automatic</option>
              </select>
            </SelectWrapper>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className={labelClass}>Fuel Type</label>
              <SelectWrapper>
                <select
                  value={formData.fuel_type}
                  onChange={(e) => updateField("fuel_type", e.target.value)}
                  className={selectClass}
                >
                  <option value="">Select</option>
                  <option value="petrol">Petrol</option>
                  <option value="diesel">Diesel</option>
                </select>
              </SelectWrapper>
            </div>
            <div>
              <label className={labelClass}>Overall Condition</label>
              <SelectWrapper>
                <select
                  value={formData.condition}
                  onChange={(e) => updateField("condition", e.target.value)}
                  className={selectClass}
                >
                  <option value="">Select</option>
                  <option value="excellent">Excellent</option>
                  <option value="good">Good</option>
                  <option value="fair">Fair</option>
                  <option value="poor">Poor</option>
                </select>
              </SelectWrapper>
            </div>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-5">
          <div>
            <label className={labelClass}>Condition of the car</label>
            <SelectWrapper>
              <select
                value={formData.vehicle_status}
                onChange={(e) => updateField("vehicle_status", e.target.value)}
                className={selectClass}
              >
                <option value="">Select</option>
                <option value="used">Runs fine (no major problems)</option>
                <option value="mechanical">Mechanical Issues / Breakdown</option>
                <option value="accident_damaged">Accident Damaged</option>
                <option value="end_of_life">End of Life / For Scrap</option>
              </select>
            </SelectWrapper>
            {scrap && (
              <p className="mt-2 text-sm text-stone-600 bg-stone-50 border border-stone-200 rounded-lg px-3 py-2">
                Scrap cars are not shown to the public. Our team looks at your car and contacts you with an offer, or
                connects you with a scrap yard.
              </p>
            )}
          </div>

          <div>
            <label className={labelClass}>NaTIS registration status</label>
            <p className="text-xs text-stone-500 mb-2">As shown on the registration papers.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(Object.keys(natisLabels) as NatisStatus[]).map((n) => (
                <label
                  key={n}
                  className={`flex flex-col px-3 py-2.5 rounded-lg border cursor-pointer text-sm transition-colors ${
                    formData.natis_status === n
                      ? "border-brand-600 bg-brand-50 text-brand-800"
                      : "border-stone-200 bg-white text-stone-700 hover:border-stone-300"
                  }`}
                >
                  <input
                    type="radio"
                    name="natis_status"
                    value={n}
                    checked={formData.natis_status === n}
                    onChange={(e) => updateField("natis_status", e.target.value)}
                    className="hidden"
                  />
                  <span className="font-medium">{natisLabels[n].label}</span>
                  <span className="text-xs text-stone-500 mt-0.5">{natisLabels[n].hint}</span>
                </label>
              ))}
            </div>
            {formData.natis_status === "deregistered" && !scrap && (
              <p className="mt-2 text-xs text-amber-700">
                Buyers will be told the car must be registered again before it can be driven on public roads.
              </p>
            )}
          </div>

          {askWriteoff && (
            <div>
              <label className={labelClass}>Was the car written off by an insurance company?</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1">
                {(Object.keys(writeoffLabels) as WriteoffStatus[]).map((w) => (
                  <label
                    key={w}
                    className={`flex flex-col px-3 py-2.5 rounded-lg border cursor-pointer text-sm transition-colors ${
                      formData.writeoff_status === w
                        ? "border-brand-600 bg-brand-50 text-brand-800"
                        : "border-stone-200 bg-white text-stone-700 hover:border-stone-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="writeoff_status"
                      value={w}
                      checked={formData.writeoff_status === w}
                      onChange={(e) => updateField("writeoff_status", e.target.value)}
                      className="hidden"
                    />
                    <span className="font-medium">{writeoffLabels[w].label}</span>
                    <span className="text-xs text-stone-500 mt-0.5">{writeoffLabels[w].hint}</span>
                  </label>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-stone-400">
                Our team checks this against the registration papers. Buyers see it on your listing.
              </p>
            </div>
          )}

          {problem && (
            <div className="border border-stone-200 rounded p-3 sm:p-4 space-y-4">
              <p className="text-sm font-medium text-stone-900">
                {damaged ? "Damage Details" : scrap ? "Car Condition" : "Mechanical Problem"}
              </p>

              {damaged && (
              <div>
                <label className={labelClass}>Type of Damage</label>
                <SelectWrapper>
                  <select
                    value={formData.damage_type}
                    onChange={(e) => updateField("damage_type", e.target.value)}
                    className={selectClass}
                  >
                    <option value="">Select</option>
                    <option value="front">Front Collision</option>
                    <option value="rear">Rear Collision</option>
                    <option value="side">Side Impact</option>
                    <option value="rollover">Rollover</option>
                    <option value="flood">Flood Damage</option>
                    <option value="fire">Fire Damage</option>
                    <option value="hail">Hail Damage</option>
                    <option value="multiple">Multiple / Extensive</option>
                  </select>
                </SelectWrapper>
              </div>
              )}

              <div>
                <label className={labelClass}>Is the car drivable?</label>
                <ChoiceGroup
                  name="is_drivable"
                  value={formData.is_drivable}
                  onChange={(v) => updateField("is_drivable", v)}
                  options={[
                    { value: "yes", label: "Yes" },
                    { value: "no", label: "No" },
                  ]}
                />
              </div>

              <div>
                <label className={labelClass}>
                  {damaged ? "Describe the damage" : scrap ? "Describe the car's condition" : "Describe the problem"}
                </label>
                <textarea
                  value={formData.damage_description}
                  onChange={(e) => updateField("damage_description", e.target.value)}
                  rows={3}
                  placeholder={
                    damaged
                      ? "What parts are affected? Is the engine/gearbox okay? Airbags deployed?"
                      : scrap
                        ? "e.g. Engine seized, stood for 5 years, rust, missing parts. Are the wheels, engine and gearbox still on the car?"
                        : "e.g. Gearbox slips, engine knocks, overheats, won't start. Has a mechanic looked at it? Any quote for the repair?"
                  }
                  className={`${inputClass} resize-none`}
                />
              </div>

              {scrap && (
                <div>
                  <label className={labelClass}>Do you have the registration papers?</label>
                  <ChoiceGroup
                    name="has_papers"
                    value={formData.has_papers}
                    onChange={(v) => updateField("has_papers", v)}
                    options={[
                      { value: "yes", label: "Yes" },
                      { value: "no", label: "No" },
                    ]}
                  />
                  {formData.has_papers === "no" && (
                    <p className="mt-1.5 text-xs text-amber-700">
                      Without papers we may not be able to buy the car, because scrap yards must be able to show it was not
                      stolen.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {formData.vehicle_status && (
            <div>
              <label className={labelClass}>
                Known Issues <span className="text-stone-400 font-normal">(optional)</span>
              </label>
              <textarea
                value={formData.known_issues}
                onChange={(e) => updateField("known_issues", e.target.value)}
                rows={3}
                placeholder="e.g. Engine light on, AC not working, dent on left door..."
                className={`${inputClass} resize-none`}
              />
              <p className="mt-1 text-xs text-stone-400">Being honest here builds trust and avoids wasted viewings.</p>
            </div>
          )}
        </div>
      )}

      {step === 4 && (
        <div className="space-y-6">
          <div>
            <p className="text-sm text-stone-500 mb-4">
              {scrap
                ? "Upload at least 1 photo of the car, more if you can (all sides and the engine)."
                : "Upload at least 3 clear photos. You can choose which one buyers see first."}
              {damaged && " Include close-ups of the damage."}
              {mechanical && " Include the engine bay and the dashboard (warning lights, km)."}
            </p>
            <PhotoUploader photos={photos} onPhotosChange={setPhotos} minimum={scrap ? 1 : 3} />
          </div>

          <div>
            <label className={labelClass}>
              Description <span className="text-stone-400 font-normal">(optional)</span>
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => updateField("description", e.target.value)}
              rows={4}
              placeholder="Why are you selling? Recent repairs, extras included, papers in order..."
              className={`${inputClass} resize-none`}
            />
          </div>
        </div>
      )}

      {step === 5 && (
        <div className="space-y-5">
          <div>
            <p className="text-sm text-stone-700">
              We need two things to show that you own this car and that the papers belong to it.
            </p>
            {scrap ? (
              <p className="text-sm text-stone-500 mt-2">Only our team sees these.</p>
            ) : (
              <p className="text-sm text-stone-500 mt-2">
                Buyers never see them. Once we have checked them, your listing shows a{" "}
                <span className="font-medium text-brand-700">Papers checked</span> badge, which helps you sell faster.
              </p>
            )}
          </div>

          <div className="border border-stone-200 rounded-lg p-3 sm:p-4 space-y-3">
            <RegistrationHelp />
            {scrap && formData.has_papers === "no" ? (
              <p className="text-sm text-stone-500">
                You said you don&apos;t have the papers, so you can skip this. Our team will discuss it with you.
              </p>
            ) : (
              <DocPicker files={papers} onChange={setPapers} label="Add registration certificate (photo or PDF)" />
            )}
          </div>

          <div className="border border-stone-200 rounded-lg p-3 sm:p-4 space-y-3">
            <CarCheckHelp />
            <DocPicker files={carCheck} onChange={setCarCheck} max={2} photosOnly label="Add photo of licence disc or VIN" />
          </div>

          <label className="flex items-start gap-2.5 text-sm text-stone-700 cursor-pointer bg-stone-50 border border-stone-200 rounded-lg p-3">
            <input
              type="checkbox"
              checked={ownerConfirmed}
              onChange={(e) => setOwnerConfirmed(e.target.checked)}
              className="mt-0.5 w-4 h-4 shrink-0 accent-brand-600"
            />
            <span>
              I confirm that I own this car or am legally allowed to sell it, that it is not stolen, and that the details
              I gave are true. I agree to the{" "}
              <Link href="/terms" target="_blank" className="text-brand-600 underline">
                Terms of Use
              </Link>
              .
            </span>
          </label>

          {!canContinue() && (
            <ul className="text-xs text-stone-500 list-disc pl-4 space-y-0.5">
              <li className="list-none -ml-4">Still needed:</li>
              {!(scrap && formData.has_papers === "no") && papers.length === 0 && <li>The registration certificate</li>}
              {carCheck.length === 0 && <li>A photo of the licence disc or VIN</li>}
              {!ownerConfirmed && <li>Tick the box above</li>}
            </ul>
          )}
        </div>
      )}

      {step === 6 && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className={labelClass}>
                {scrap
                  ? "What do you want for it? (NAD)"
                  : formData.sale_type === "auction"
                    ? "Starting / reserve price (NAD)"
                    : "Your bargain price (NAD)"}
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <span className="text-stone-500 font-medium text-sm">N$</span>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="off"
                  value={formData.asking_price}
                  onChange={(e) => updateField("asking_price", e.target.value.replace(/\D/g, ""))}
                  placeholder={scrap ? "e.g. 5000" : "e.g. 95000"}
                  className={`${inputClass} pl-10`}
                />
              </div>
            </div>
            {!scrap && (
            <div>
              <label className={labelClass}>
                Normal market value <span className="text-stone-400 font-normal">(optional)</span>
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <span className="text-stone-500 font-medium text-sm">N$</span>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="off"
                  value={formData.market_value}
                  onChange={(e) => updateField("market_value", e.target.value.replace(/\D/g, ""))}
                  placeholder="e.g. 140000"
                  className={`${inputClass} pl-10`}
                />
              </div>
            </div>
            )}
          </div>
          {!scrap && price > 0 && market > price && (
            <p className="text-sm text-brand-700 bg-brand-50 border border-brand-200 rounded px-3 py-2">
              Buyers will see this as {Math.round(((market - price) / market) * 100)}% below market — saving them{" "}
              {formatCurrency(market - price)}.
            </p>
          )}

          {!scrap && (
          <div>
            <label className={labelClass}>How do you want to sell?</label>
            <ChoiceGroup
              name="sale_type"
              value={formData.sale_type}
              onChange={(v) => updateField("sale_type", v)}
              options={[
                { value: "offers", label: "Accept offers", hint: "Buyers send offers, you pick one" },
                { value: "auction", label: "Auction", hint: "Highest bid by the deadline" },
              ]}
            />
          </div>
          )}

          {canSwap && (
            <div>
              <SwapFields value={swap} onChange={setSwap} />
              {swap.open_to_swap && !swap.swap_topup && (
                <p className="mt-1 text-xs text-stone-500">Choose how the cash top-up works to continue.</p>
              )}
            </div>
          )}

          {!scrap && formData.sale_type === "auction" && (
            <div>
              <label className={labelClass}>Auction length</label>
              <SelectWrapper>
                <select
                  value={formData.auction_days}
                  onChange={(e) => updateField("auction_days", e.target.value)}
                  className={selectClass}
                >
                  <option value="3">3 days</option>
                  <option value="5">5 days</option>
                  <option value="7">7 days</option>
                  <option value="14">14 days</option>
                </select>
              </SelectWrapper>
              <p className="mt-1 text-xs text-stone-400">The countdown starts once your listing is approved and goes live.</p>
            </div>
          )}

          <div>
            <label className={labelClass}>Where is the car?</label>
            <SelectWrapper>
              <select
                value={formData.location}
                onChange={(e) => updateField("location", e.target.value)}
                className={selectClass}
              >
                <option value="">Select town/city</option>
                {namibianTowns.map((town) => (
                  <option key={town} value={town}>
                    {town}
                  </option>
                ))}
              </select>
            </SelectWrapper>
          </div>

          <p className="text-xs text-stone-400">
            {scrap
              ? "Our team will look at your car and contact you on the phone number on your profile. Your car is not shown to the public."
              : "Your listing will be checked by our team before it goes live. Buyers contact you through NamBuyer messages — your phone number is never shown publicly."}
          </p>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 mt-6 pt-5 border-t border-stone-100">
        {step > 1 ? (
          <button
            onClick={() => setStep((s) => s - 1)}
            className="-ml-2 px-2 py-2.5 text-sm text-stone-500 hover:text-stone-900 font-medium transition-colors"
          >
            Back
          </button>
        ) : (
          <div />
        )}

        {step < TOTAL_STEPS ? (
          <button
            onClick={() => canContinue() && setStep((s) => s + 1)}
            disabled={!canContinue()}
            className="px-5 py-2.5 rounded bg-brand-600 hover:bg-brand-700 text-white font-medium disabled:bg-stone-200 disabled:text-stone-400 disabled:cursor-not-allowed transition-colors text-sm"
          >
            Continue
          </button>
        ) : (
          <button
            onClick={handleSubmit}
            disabled={!canContinue() || submitting}
            className="px-5 py-2.5 rounded bg-brand-600 hover:bg-brand-700 text-white font-medium disabled:bg-stone-200 disabled:text-stone-400 disabled:cursor-not-allowed transition-colors text-sm"
          >
            {submitting ? "Submitting..." : scrap ? "Send to NamBuyer" : "Submit for approval"}
          </button>
        )}
      </div>
    </div>
  );
}
