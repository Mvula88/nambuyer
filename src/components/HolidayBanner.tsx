"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Gift, X } from "lucide-react";

// Holiday banner above the header, until the end of 6 January 2027 (Namibian time).
// Visitors who close it don't see it again. Delete this file and its uses in Navbar after the season.
const CLOSED_KEY = "nb_holiday_2026_closed";
const ENDS_AT = Date.UTC(2027, 0, 6, 22, 0); // 7 Jan 2027 00:00 in Namibia

/** Fixed height, so the space kept for it under the fixed header always matches. */
export const holidayBannerHeight = "h-[52px] sm:h-10";

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

function shouldShow(): boolean {
  if (Date.now() >= ENDS_AT) return false;
  try {
    return localStorage.getItem(CLOSED_KEY) !== "1";
  } catch {
    return true;
  }
}

function close() {
  try {
    localStorage.setItem(CLOSED_KEY, "1");
  } catch {
    // storage unavailable: it hides for this page view only
  }
  listeners.forEach((fn) => fn());
}

/** Whether the banner is showing. The server renders it, so most visitors get no jump when the page loads. */
export function useHolidayBanner(hidden: boolean): boolean {
  const show = useSyncExternalStore(subscribe, shouldShow, () => Date.now() < ENDS_AT);
  return show && !hidden;
}

export default function HolidayBanner() {
  return (
    <div className={`${holidayBannerHeight} bg-brand-600 text-white`}>
      <div className="h-full max-w-[1320px] mx-auto pl-4 pr-2 sm:px-6 flex items-center gap-2.5 text-[13px] sm:text-sm leading-snug">
        <Gift className="w-4 h-4 shrink-0" aria-hidden />
        <p className="flex-1 min-w-0 sm:text-center">
          <strong className="font-bold">Selling before the new year?</strong>{" "}
          <span className="text-white/85">
            <span className="sm:hidden">List your car free.</span>
            <span className="hidden sm:inline">List your car free and buyers across Namibia send you offers.</span>
          </span>{" "}
          <Link href="/sell" className="font-bold underline underline-offset-[3px] whitespace-nowrap hover:text-white/90">
            List your car
          </Link>
        </p>
        <button
          type="button"
          onClick={close}
          aria-label="Close this message"
          className="shrink-0 w-9 h-9 flex items-center justify-center rounded-full text-white/80 hover:text-white hover:bg-white/10"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
