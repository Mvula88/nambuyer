"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase-client";
import { SOLD_PAGE_MIN } from "@/lib/utils";

/** Footer link to the Sold page. Shows nothing until the page is live (enough NamBuyer sales). */
export default function SoldPageLink({ className }: { className?: string }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    createClient()
      .from("listings")
      .select("id", { count: "exact", head: true })
      .eq("status", "sold")
      .eq("sold_via", "nambuyer")
      .neq("vehicle_status", "end_of_life")
      .then(({ count }) => setShow((count || 0) >= SOLD_PAGE_MIN));
  }, []);

  if (!show) return null;
  return (
    <li>
      <Link href="/sold" className={className}>
        Cars sold on NamBuyer
      </Link>
    </li>
  );
}
