import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export const safetyTips = [
  "View the car in person before you pay anything.",
  "Never pay a deposit to someone you have not met, or to \"hold\" a car.",
  "Check the registration papers: the name and ID must match the seller, and the VIN and engine numbers must match the car.",
  "Ask a mechanic to check the car, especially if it is damaged or built-up.",
  "Check roadworthiness. A damaged or built-up car may need repairs and a roadworthy test before it can be registered or driven.",
  "Meet in a busy public place in daylight, and bring someone with you.",
  "Pay by a bank transfer you can trace, and only once you have the car and the signed papers.",
];

export default function SafetyTips({ compact = false }: { compact?: boolean }) {
  const tips = compact ? safetyTips.slice(0, 4) : safetyTips;
  return (
    <div className="bg-white border border-stone-200 rounded-xl p-4 sm:p-5">
      <h2 className="flex items-center gap-2 font-semibold text-stone-900 text-sm uppercase tracking-wider">
        <ShieldAlert className="w-4 h-4 text-brand-700" />
        Stay safe when buying
      </h2>
      <ul className="mt-3 space-y-2 text-sm text-stone-700">
        {tips.map((t) => (
          <li key={t} className="flex gap-2.5">
            <span aria-hidden className="mt-[7px] w-1.5 h-1.5 rounded-full bg-brand-600 shrink-0" />
            <span>{t}</span>
          </li>
        ))}
      </ul>
      {compact && (
        <Link href="/safety" className="inline-block mt-3 text-sm font-medium text-brand-700 underline underline-offset-4">
          All safety tips
        </Link>
      )}
    </div>
  );
}
