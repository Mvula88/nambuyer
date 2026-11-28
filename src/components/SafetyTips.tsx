import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export const safetyTips = [
  "View the car in person before you pay anything.",
  "Never pay a deposit to someone you have not met, or to \"hold\" a car.",
  "Check the registration papers: the name and ID must match the seller, and the VIN and engine numbers must match the car.",
  "Ask a mechanic to check the car, especially if it is damaged or rebuilt.",
  "Check roadworthiness. A damaged or rebuilt car may need repairs and a roadworthy test before it can be registered or driven.",
  "Meet in a busy public place in daylight, and bring someone with you.",
  "Pay by a bank transfer you can trace, and only once you have the car and the signed papers.",
];

export default function SafetyTips({ compact = false }: { compact?: boolean }) {
  const tips = compact ? safetyTips.slice(0, 4) : safetyTips;
  return (
    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 sm:p-5">
      <p className="flex items-center gap-2 font-semibold text-amber-900 text-sm">
        <ShieldAlert className="w-4 h-4" />
        Stay safe when buying
      </p>
      <ul className="mt-3 space-y-2 text-sm text-amber-900/90">
        {tips.map((t) => (
          <li key={t} className="flex gap-2">
            <span aria-hidden className="mt-2 w-1 h-1 rounded-full bg-amber-700 shrink-0" />
            <span>{t}</span>
          </li>
        ))}
      </ul>
      {compact && (
        <Link href="/safety" className="inline-block mt-3 text-sm font-medium text-amber-900 underline underline-offset-2">
          All safety tips
        </Link>
      )}
    </div>
  );
}
