"use client";

import { useEffect, useState } from "react";
import { Check, Link2, Share2 } from "lucide-react";

function WhatsAppIcon() {
  return (
    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981z" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path d="M9 8h-3v4h3v12h5v-12h3.642l.358-4h-4v-1.667c0-.955.192-1.333 1.115-1.333h2.885v-5h-3.808c-3.596 0-5.192 1.583-5.192 4.615v3.385z" />
    </svg>
  );
}

/** Share a listing on WhatsApp / Facebook, copy the link, or use the phone's share sheet. */
export default function ShareButtons({ title, price }: { title: string; price: string }) {
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);

  useEffect(() => {
    // Only known once the page runs in the browser
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCanShare("share" in navigator);
  }, []);

  const url = () => (typeof window !== "undefined" ? window.location.href.split("?")[0] : "");
  const text = () => `${title} for ${price} on NamBuyer`;

  const open = (href: string) => window.open(href, "_blank", "noopener,noreferrer");

  const whatsapp = () => open(`https://wa.me/?text=${encodeURIComponent(`${text()}\n${url()}`)}`);
  const facebook = () => open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url())}`);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link:", url());
    }
  };
  const nativeShare = async () => {
    try {
      await navigator.share({ title: text(), url: url() });
    } catch {
      // User closed the share sheet
    }
  };

  const btn = "sm:flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 sm:py-2 rounded-lg border text-xs font-semibold transition-colors";

  return (
    <div>
      <p className="text-xs text-stone-400 mb-2">Share this car</p>
      {/* Phones: two per row so the labels never get squeezed or overflow */}
      <div className="grid grid-cols-2 gap-2 sm:flex">
        <button onClick={whatsapp} className={`${btn} border-[#25D366] text-[#128C7E] hover:bg-[#25D366]/10`}>
          <WhatsAppIcon />
          WhatsApp
        </button>
        <button onClick={facebook} className={`${btn} border-[#1877F2] text-[#1877F2] hover:bg-[#1877F2]/10`}>
          <FacebookIcon />
          Facebook
        </button>
        <button onClick={copy} className={`${btn} border-stone-300 text-stone-700 hover:bg-stone-50 ${canShare ? "" : "col-span-2"}`} aria-label="Copy link">
          {copied ? <Check className="w-4 h-4" /> : <Link2 className="w-4 h-4" />}
          {copied ? "Copied" : "Copy"}
        </button>
        {canShare && (
          <button onClick={nativeShare} className={`${btn} border-stone-300 text-stone-700 hover:bg-stone-50 sm:hidden`} aria-label="More">
            <Share2 className="w-4 h-4" />
            More
          </button>
        )}
      </div>
    </div>
  );
}
