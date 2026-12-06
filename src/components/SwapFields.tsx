"use client";

import { swapTopupLabels } from "@/lib/utils";
import { SwapTopup } from "@/types";

export interface SwapValues {
  open_to_swap: boolean;
  swap_wants: string;
  swap_topup: SwapTopup | "";
}

const inputClass =
  "w-full bg-white border border-stone-300 rounded px-3 py-2.5 text-stone-900 placeholder-stone-400 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-sm";

/** "Swap it" check box with what the seller would swap for and which way the cash top-up goes. */
export default function SwapFields({ value, onChange }: { value: SwapValues; onChange: (v: SwapValues) => void }) {
  const set = (patch: Partial<SwapValues>) => onChange({ ...value, ...patch });

  return (
    <div className={`rounded-lg border p-4 ${value.open_to_swap ? "border-brand-300 bg-brand-50/50" : "border-stone-200 bg-white"}`}>
      <label className="flex items-start gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={value.open_to_swap}
          onChange={(e) => set({ open_to_swap: e.target.checked })}
          className="mt-0.5 h-4 w-4 accent-brand-600"
        />
        <span>
          <span className="block text-sm font-medium text-stone-900">I&apos;m also open to swaps</span>
          <span className="block text-xs text-stone-500 mt-0.5">
            Buyers can offer their car instead of cash, with or without a top-up. You still decide.
          </span>
        </span>
      </label>

      {value.open_to_swap && (
        <div className="mt-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">
              What would you swap for? <span className="text-stone-400 font-normal">(optional)</span>
            </label>
            <input
              value={value.swap_wants}
              onChange={(e) => set({ swap_wants: e.target.value.slice(0, 200) })}
              placeholder="e.g. Bakkie, Hilux or Ranger, diesel"
              className={inputClass}
              autoComplete="off"
            />
          </div>
          <div>
            <p className="block text-sm font-medium text-stone-700 mb-1">Cash top-up</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(Object.keys(swapTopupLabels) as SwapTopup[]).map((t) => (
                <label
                  key={t}
                  className={`px-3 py-2.5 rounded-lg border cursor-pointer text-sm font-medium text-center transition-colors ${
                    value.swap_topup === t
                      ? "border-brand-600 bg-brand-50 text-brand-700"
                      : "border-stone-200 bg-white text-stone-700 hover:border-stone-300"
                  }`}
                >
                  <input
                    type="radio"
                    name="swap_topup"
                    value={t}
                    checked={value.swap_topup === t}
                    onChange={() => set({ swap_topup: t })}
                    className="hidden"
                  />
                  {swapTopupLabels[t].seller}
                </label>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Database values for a listing's swap fields (cleared when the seller isn't open to swaps). */
export function swapPayload(v: SwapValues) {
  return v.open_to_swap
    ? { open_to_swap: true, swap_wants: v.swap_wants.trim() || null, swap_topup: v.swap_topup || null }
    : { open_to_swap: false, swap_wants: null, swap_topup: null };
}
