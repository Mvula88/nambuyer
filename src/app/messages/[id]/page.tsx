"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import Navbar from "@/components/Navbar";
import RequireLogin from "@/components/RequireLogin";
import StatusBadge from "@/components/StatusBadge";
import OffersList, { BidWithBidder } from "@/components/OffersList";
import { createClient } from "@/lib/supabase-client";
import { errorMessage, formatCurrency, formatDateTime, listingTitle } from "@/lib/utils";
import { Message } from "@/types";
import { ConversationDetail, conversationSelect } from "@/lib/conversations";

function Chat({ user, id }: { user: User; id: string }) {
  const [conv, setConv] = useState<ConversationDetail | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [bids, setBids] = useState<BidWithBidder[]>([]);
  const [loading, setLoading] = useState(true);
  // A swap proposal from the listing page arrives as ?draft=... and is pre-filled for the buyer to complete
  const [body, setBody] = useState(() =>
    typeof window === "undefined" ? "" : (new URLSearchParams(window.location.search).get("draft") || "").slice(0, 1000)
  );
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  const fetchBids = useCallback(async (c: ConversationDetail) => {
    const { data } = await createClient()
      .from("bids")
      .select("*, bidder:profiles!bids_bidder_id_fkey(full_name, location)")
      .eq("listing_id", c.listing_id)
      .eq("bidder_id", c.buyer_id)
      .order("created_at", { ascending: false });
    setBids((data as BidWithBidder[]) || []);
  }, []);

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase.from("conversations").select(conversationSelect).eq("id", id).single();
    const c = (data as ConversationDetail) || null;
    setConv(c);
    if (c) {
      const { data: msgs } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", id)
        .order("created_at", { ascending: true });
      setMessages((msgs as Message[]) || []);
      fetchBids(c);
      supabase.rpc("mark_conversation_read", { p_conversation_id: id });
    }
    setLoading(false);
  }, [id, fetchBids]);

  useEffect(() => {
    // Async fetch: state is set after the request resolves
    // eslint-disable-next-line react-hooks/set-state-in-effect
load();
  }, [load]);

  // Live updates for new messages
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`messages:${id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${id}` },
        (payload) => {
          const msg = payload.new as Message;
          setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
          if (msg.sender_id !== user.id) {
            supabase.rpc("mark_conversation_read", { p_conversation_id: id });
          }
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [id, user.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages.length]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = body.trim();
    if (!text) return;
    setSending(true);
    setError("");
    const { data, error: insertError } = await createClient()
      .from("messages")
      .insert({ conversation_id: id, sender_id: user.id, body: text })
      .select()
      .single();
    if (insertError) {
      setError(errorMessage(insertError, "Message not sent."));
    } else {
      setBody("");
      setMessages((prev) => (prev.some((m) => m.id === data.id) ? prev : [...prev, data as Message]));
    }
    setSending(false);
  };

  if (loading) return <p className="text-stone-400 text-sm pt-4">Loading...</p>;
  if (!conv) {
    return (
      <p className="text-stone-500 pt-4">
        Conversation not found.{" "}
        <Link href="/messages" className="text-brand-600">
          Back to messages
        </Link>
      </p>
    );
  }

  const iAmSeller = conv.seller_id === user.id;
  const other = iAmSeller ? conv.buyer?.full_name : conv.seller?.full_name;
  const photo = [...(conv.listing?.listing_photos || [])].sort((a, b) => a.position - b.position)[0];

  return (
    <div className="flex flex-col h-[calc(100dvh-5.25rem-env(safe-area-inset-bottom))] md:h-[calc(100dvh-8rem)]">
      {/* Header */}
      <div className="shrink-0 bg-white border border-stone-200 rounded-t-xl p-2 sm:p-3 flex items-center gap-2 sm:gap-3">
        <Link
          href="/messages"
          className="shrink-0 w-10 h-10 -my-1 flex items-center justify-center rounded-lg text-stone-400 hover:text-stone-900 hover:bg-stone-100"
          aria-label="Back"
        >
          &larr;
        </Link>
        {conv.listing && (
          <Link href={`/cars/${conv.listing.id}`} className="flex items-center gap-3 flex-1 min-w-0">
            <div className="w-12 h-9 sm:w-14 sm:h-10 shrink-0 rounded overflow-hidden bg-stone-100">
              {photo && <img src={photo.photo_url} alt="" className="w-full h-full object-cover" />}
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-stone-900 truncate">{other || "NamBuyer member"}</p>
              <p className="text-xs text-stone-500 truncate">
                {listingTitle(conv.listing)} · {formatCurrency(conv.listing.asking_price)}
              </p>
            </div>
          </Link>
        )}
        {conv.listing && <StatusBadge status={conv.listing.status} />}
      </div>

      {/* Offers from this buyer, so the deal and the chat sit together */}
      {bids.length > 0 && (
        <div className="shrink-0 bg-stone-50 border-x border-stone-200 p-3 max-h-32 sm:max-h-48 overflow-y-auto overscroll-contain">
          <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-2">
            {iAmSeller ? "Offers from this buyer" : "Your offers on this car"}
          </p>
          <OffersList
            bids={bids}
            canRespond={iAmSeller && conv.listing?.status === "active"}
            onChanged={load}
          />
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain bg-white border-x border-stone-200 p-3 sm:p-4 space-y-3">
        {messages.length === 0 && (
          <p className="text-center text-sm text-stone-400 py-10">
            Say hello! Ask about the car, arrange a viewing or agree on a price.
          </p>
        )}
        {messages.map((m) => {
          const mine = m.sender_id === user.id;
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[85%] sm:max-w-[80%] min-w-0 rounded-2xl px-3.5 sm:px-4 py-2 text-sm ${
                  mine ? "bg-brand-600 text-white rounded-br-sm" : "bg-stone-100 text-stone-900 rounded-bl-sm"
                }`}
              >
                <p className="whitespace-pre-line break-words wrap-anywhere">{m.body}</p>
                <p className={`text-[10px] mt-1 ${mine ? "text-brand-100" : "text-stone-400"}`}>
                  {formatDateTime(m.created_at)}
                  {mine && m.read_at ? " · Seen" : ""}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <form onSubmit={send} className="shrink-0 bg-white border border-stone-200 rounded-b-xl p-2 sm:p-3 flex gap-2">
        <input
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Type a message..."
          enterKeyHint="send"
          className="flex-1 min-w-0 bg-stone-50 border border-stone-200 rounded-lg px-3 py-2.5 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
        />
        <button
          type="submit"
          disabled={sending || !body.trim()}
          className="shrink-0 px-4 sm:px-5 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold disabled:bg-stone-300"
        >
          Send
        </button>
      </form>
      {error && <p className="shrink-0 text-sm text-red-600 mt-2">{error}</p>}
      <p className="shrink-0 text-[11px] leading-snug text-stone-400 mt-1.5 sm:mt-2 text-center">
        Keep chats on NamBuyer. Never pay before seeing the car and its papers.
      </p>
    </div>
  );
}

export default function ConversationPage() {
  const params = useParams();
  const id = params.id as string;
  return (
    <div className="min-h-dvh bg-stone-50">
      <Navbar />
      <main className="pt-[76px] md:pt-24 pb-2 md:pb-4">
        <div className="max-w-3xl mx-auto px-2 sm:px-6 lg:px-8">
          <RequireLogin>{(user) => <Chat user={user} id={id} />}</RequireLogin>
        </div>
      </main>
    </div>
  );
}
