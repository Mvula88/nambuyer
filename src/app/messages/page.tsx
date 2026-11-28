"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import Navbar from "@/components/Navbar";
import RequireLogin from "@/components/RequireLogin";
import { createClient } from "@/lib/supabase-client";
import { formatDateTime, listingTitle } from "@/lib/utils";
import { Message } from "@/types";
import { ConversationDetail, conversationSelect } from "@/lib/conversations";

function Inbox({ user }: { user: User }) {
  const [conversations, setConversations] = useState<ConversationDetail[]>([]);
  const [lastMessages, setLastMessages] = useState<Record<string, Message>>({});
  const [unread, setUnread] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from("conversations")
        .select(conversationSelect)
        .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
        .order("last_message_at", { ascending: false });
      const convs = (data as ConversationDetail[]) || [];
      setConversations(convs);

      if (convs.length > 0) {
        const { data: msgs } = await supabase
          .from("messages")
          .select("*")
          .in(
            "conversation_id",
            convs.map((c) => c.id)
          )
          .order("created_at", { ascending: false })
          .limit(500);
        const last: Record<string, Message> = {};
        const counts: Record<string, number> = {};
        for (const m of (msgs as Message[]) || []) {
          if (!last[m.conversation_id]) last[m.conversation_id] = m;
          if (m.sender_id !== user.id && !m.read_at) counts[m.conversation_id] = (counts[m.conversation_id] || 0) + 1;
        }
        setLastMessages(last);
        setUnread(counts);
      }
      setLoading(false);
    };
    load();
  }, [user.id]);

  if (loading) return <p className="text-stone-400 text-sm">Loading...</p>;

  if (conversations.length === 0) {
    return (
      <div className="text-center py-12 sm:py-16 px-4 border border-dashed border-stone-200 rounded-xl bg-white">
        <p className="text-stone-500 mb-1">No conversations yet.</p>
        <p className="text-stone-400 text-sm mb-4">Open a car and tap &ldquo;Message seller&rdquo; to start a deal.</p>
        <Link href="/cars" className="inline-block bg-brand-600 text-white px-5 py-2.5 rounded-lg text-sm font-semibold">
          Browse cars
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white border border-stone-200 rounded-xl divide-y divide-stone-100 overflow-hidden">
      {conversations.map((c) => {
        const iAmSeller = c.seller_id === user.id;
        const other = iAmSeller ? c.buyer?.full_name : c.seller?.full_name;
        const last = lastMessages[c.id];
        const photo = [...(c.listing?.listing_photos || [])].sort((a, b) => a.position - b.position)[0];
        const count = unread[c.id] || 0;
        return (
          <Link key={c.id} href={`/messages/${c.id}`} className="flex gap-3 p-3 sm:p-4 hover:bg-stone-50 transition-colors">
            <div className="w-14 h-11 sm:w-16 sm:h-12 shrink-0 rounded overflow-hidden bg-stone-100">
              {photo && <img src={photo.photo_url} alt="" className="w-full h-full object-cover" />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <p className={`truncate ${count ? "font-bold text-stone-900" : "font-medium text-stone-900"}`}>
                  {other || "NamBuyer member"}
                  <span className="text-stone-400 font-normal"> · {iAmSeller ? "buyer" : "seller"}</span>
                </p>
                <span className="text-[11px] sm:text-xs text-stone-400 shrink-0">{formatDateTime(c.last_message_at)}</span>
              </div>
              <p className="text-xs text-stone-500 truncate">{c.listing ? listingTitle(c.listing) : "Listing removed"}</p>
              <div className="flex items-center justify-between gap-2 mt-0.5">
                <p className={`text-sm truncate ${count ? "text-stone-900" : "text-stone-500"}`}>
                  {last ? `${last.sender_id === user.id ? "You: " : ""}${last.body}` : "No messages yet"}
                </p>
                {count > 0 && (
                  <span className="shrink-0 min-w-5 h-5 px-1.5 rounded-full bg-fresh-300 text-brand-900 text-[11px] font-bold flex items-center justify-center">
                    {count}
                  </span>
                )}
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

export default function MessagesPage() {
  return (
    <div className="min-h-screen bg-stone-50">
      <Navbar />
      <main className="pt-24 sm:pt-28 pb-12 sm:pb-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-2xl md:text-3xl font-bold text-stone-900 tracking-tight mb-4 sm:mb-6">Messages</h1>
          <RequireLogin>{(user) => <Inbox user={user} />}</RequireLogin>
        </div>
      </main>
    </div>
  );
}
