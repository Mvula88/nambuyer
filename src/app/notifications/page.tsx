"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RequireLogin from "@/components/RequireLogin";
import { createClient } from "@/lib/supabase-client";
import { formatDateTime } from "@/lib/utils";
import { AppNotification } from "@/types";

function NotificationList({ user }: { user: User }) {
  const [items, setItems] = useState<AppNotification[] | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(100)
      .then(({ data }) => {
        setItems((data as AppNotification[]) || []);
        // Opening the page marks everything as read
        supabase.rpc("mark_notifications_read").then(() => window.dispatchEvent(new Event("notifications-read")));
      });
  }, [user.id]);

  if (items === null) return <p className="text-stone-400 text-sm">Loading...</p>;

  if (items.length === 0) {
    return (
      <div className="text-center py-12 sm:py-16 px-4 border border-dashed border-stone-200 rounded-xl bg-white">
        <p className="text-stone-500">No notifications yet.</p>
        <p className="text-sm text-stone-400 mt-1">You&apos;ll see offers, messages and saved-search matches here.</p>
      </div>
    );
  }

  return (
    <div className="bg-white border border-stone-200 rounded-xl divide-y divide-stone-100 overflow-hidden">
      {items.map((n) => {
        const inner = (
          <div className="flex gap-3 p-3.5 sm:p-4">
            <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${n.read_at ? "bg-transparent" : "bg-brand-600"}`} />
            <div className="min-w-0">
              <p className={`text-sm break-words ${n.read_at ? "text-stone-700" : "text-stone-900 font-semibold"}`}>{n.title}</p>
              {n.body && <p className="text-sm text-stone-500 mt-0.5 break-words">{n.body}</p>}
              <p className="text-xs text-stone-400 mt-1">{formatDateTime(n.created_at)}</p>
            </div>
          </div>
        );
        return n.link ? (
          <Link key={n.id} href={n.link} className="block hover:bg-stone-50">
            {inner}
          </Link>
        ) : (
          <div key={n.id}>{inner}</div>
        );
      })}
    </div>
  );
}

export default function NotificationsPage() {
  return (
    <div className="min-h-screen bg-stone-50">
      <Navbar />
      <main className="pt-24 sm:pt-28 pb-12 sm:pb-20">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-[22px] md:text-[28px] font-bold text-stone-900 mb-4 sm:mb-6">Notifications</h1>
          <RequireLogin>{(user) => <NotificationList user={user} />}</RequireLogin>
        </div>
      </main>
      <Footer />
    </div>
  );
}
