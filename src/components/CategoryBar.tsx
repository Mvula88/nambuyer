"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ArrowLeftRight, BadgePercent, LayoutGrid, Tag, TriangleAlert, Wrench } from "lucide-react";
import type { LucideIcon } from "lucide-react";

type Category = { label: string; short?: string; icon: LucideIcon; key: string; value: string };

// Each category is one Browse cars filter, so the row and the filters always agree
const categories: Category[] = [
  { label: "All", icon: LayoutGrid, key: "", value: "" },
  { label: "Bargains", icon: BadgePercent, key: "deals", value: "1" },
  { label: "Accident damaged", short: "Damaged", icon: TriangleAlert, key: "type", value: "damaged" },
  { label: "Mechanical issues", short: "Mechanical", icon: Wrench, key: "type", value: "mechanical" },
  { label: "Swaps", icon: ArrowLeftRight, key: "swap", value: "1" },
  { label: "Under N$50k", short: "Under 50k", icon: Tag, key: "max", value: "50000" },
];

const categoryKeys = ["deals", "type", "swap", "max"];

export default function CategoryBar() {
  const pathname = usePathname();
  const params = useSearchParams();
  const onCars = pathname === "/cars";
  const anyCategory = onCars && categoryKeys.some((k) => params.get(k));

  const hrefFor = (c: Category) => {
    if (!c.key) return "/cars";
    // On Browse cars, keep the search and other filters; replace only this kind of filter
    const next = new URLSearchParams(onCars ? params.toString() : "");
    categoryKeys.forEach((k) => next.delete(k));
    next.set(c.key, c.value);
    return `/cars?${next}`;
  };

  const isActive = (c: Category) => (c.key ? onCars && params.get(c.key) === c.value : !anyCategory);

  return (
    <nav aria-label="Categories" className="border-b border-stone-200 bg-white">
      <div className="max-w-[1320px] mx-auto">
        <ul className="flex gap-6 px-4 md:justify-center md:gap-8 md:px-6 lg:gap-10 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {categories.map((c) => {
            const active = isActive(c);
            const Icon = c.icon;
            return (
              <li key={c.label} className="shrink-0">
                <Link
                  href={hrefFor(c)}
                  aria-current={active ? "page" : undefined}
                  className={`flex flex-col items-center gap-1.5 pt-3 pb-2.5 border-b-2 text-[12px] md:text-[13px] font-medium whitespace-nowrap transition-colors ${
                    active ? "border-ink text-ink !font-semibold" : "border-transparent text-stone-500 hover:text-ink hover:border-stone-300"
                  }`}
                >
                  <Icon className="w-[22px] h-[22px]" strokeWidth={1.5} aria-hidden />
                  {c.short ? (
                    <>
                      <span className="sm:hidden">{c.short}</span>
                      <span className="hidden sm:inline">{c.label}</span>
                    </>
                  ) : (
                    c.label
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
