"use client";

import { usePathname, useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { savedCarsReady, toggleSaved, useSavedCars } from "@/lib/savedCars";

/** Heart on a car photo. Logged-out visitors are sent to log in first, then back here. */
export default function SaveCarButton({ listingId, className = "" }: { listingId: string; className?: string }) {
  const { ids } = useSavedCars();
  const router = useRouter();
  const pathname = usePathname();
  const saved = ids.has(listingId);

  const onClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    // A tap while the page is still starting up waits for the login check instead of doing nothing
    const { userId } = await savedCarsReady();
    if (!userId) {
      router.push(`/login?next=${encodeURIComponent(pathname || "/cars")}`);
      return;
    }
    toggleSaved(listingId);
  };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={saved}
      aria-label={saved ? "Remove from saved cars" : "Save this car"}
      className={`w-11 h-11 flex items-center justify-center rounded-full transition-transform active:scale-90 ${className}`}
    >
      <Heart
        className={`w-[26px] h-[26px] drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)] ${saved ? "fill-red-500 text-white" : "fill-black/35 text-white"}`}
        strokeWidth={2}
      />
    </button>
  );
}
