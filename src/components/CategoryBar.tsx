"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ArrowLeftRight, Bus, Car, CarFront, LayoutGrid, Tag, TriangleAlert, Truck, Wrench } from "lucide-react";
import type { LucideIcon } from "lucide-react";

type Category = { label: string; icon: LucideIcon; key: string; value: string };

// Each category is one Browse cars filter, so the row and the filters always agree
const categories: Category[] = [
  { label: "All", icon: LayoutGrid, key: "", value: "" },
  { label: "Cars", icon: Car, key: "body", value: "car" },
  { label: "Bakkies", icon: Truck, key: "body", value: "bakkie" },
  { label: "SUVs", icon: CarFront, key: "body", value: "suv" },
  { label: "Minibuses", icon: Bus, key: "body", value: "minibus" },
  { label: "Accident damaged", icon: TriangleAlert, key: "type", value: "damaged" },
  { label: "Non-runners", icon: Wrench, key: "type", value: "mechanical" },
  { label: "Swaps", icon: ArrowLeftRight, key: "swap", value: "1" },
  { label: "Under N$50k", icon: Tag, key: "max", value: "50000" },
];

const categoryKeys = ["body", "type", "swap", "max"];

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
      <div className="max-w-[1320px] mx-auto px-2 sm:px-6">
        <ul className="flex gap-2 sm:gap-6 lg:gap-8 overflow-x-auto lg:justify-center [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {categories.map((c) => {
            const active = isActive(c);
            const Icon = c.icon;
            return (
              <li key={c.label} className="shrink-0">
                <Link
                  href={hrefFor(c)}
                  aria-current={active ? "page" : undefined}
                  className={`flex flex-col items-center gap-1.5 px-2 pt-3 pb-2.5 border-b-2 text-[13px] sm:text-sm whitespace-nowrap transition-colors ${
                    active ? "border-ink text-ink font-semibold" : "border-transparent text-stone-500 hover:text-ink hover:border-stone-300"
                  }`}
                >
                  <Icon className="w-6 h-6" strokeWidth={1.6} aria-hidden />
                  {c.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
