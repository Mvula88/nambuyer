"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { Bell, Menu, X } from "lucide-react";
import { createClient } from "@/lib/supabase-client";
import { useAuth } from "@/lib/useAuth";
import { useHasAccount } from "@/lib/accountMemory";
import { signOutToHome } from "@/lib/signOut";
import { usePartsLive } from "@/lib/usePartsLive";

export default function Navbar() {
  const pathname = usePathname();
  const { user, profile } = useAuth();
  const hasAccount = useHasAccount();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [unreadNotifs, setUnreadNotifs] = useState(0);
  const partsLive = usePartsLive();

  useEffect(() => {
    if (!user) return;
    const supabase = createClient();
    const fetchUnread = async () => {
      const { data: convs } = await supabase
        .from("conversations")
        .select("id")
        .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`);
      const ids = (convs || []).map((c) => c.id);
      if (ids.length === 0) return setUnread(0);
      const { count } = await supabase
        .from("messages")
        .select("id", { count: "exact", head: true })
        .in("conversation_id", ids)
        .neq("sender_id", user.id)
        .is("read_at", null);
      setUnread(count || 0);
    };
    const fetchNotifs = async () => {
      const { count } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .is("read_at", null);
      setUnreadNotifs(count || 0);
    };
    const refresh = () => {
      fetchUnread();
      fetchNotifs();
    };
    refresh();
    const timer = setInterval(refresh, 30000);
    window.addEventListener("notifications-read", fetchNotifs);
    return () => {
      clearInterval(timer);
      window.removeEventListener("notifications-read", fetchNotifs);
    };
  }, [user, pathname]);

  // Keep the page behind the open mobile menu from scrolling
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Close it if the window grows to desktop width, where the menu is hidden
    const desktop = window.matchMedia("(min-width: 768px)");
    const onChange = () => desktop.matches && setMobileMenuOpen(false);
    desktop.addEventListener("change", onChange);
    return () => {
      document.body.style.overflow = previous;
      desktop.removeEventListener("change", onChange);
    };
  }, [mobileMenuOpen]);

  const handleLogout = async () => {
    setMobileMenuOpen(false);
    await signOutToHome();
  };

  const centerLink = "px-2 py-2 text-sm font-medium text-stone-600 hover:text-ink transition-colors";
  // Highlight the menu item for the page you're on, so it's clear where you are
  const isActive = (path: string) => pathname === path || pathname.startsWith(`${path}/`);
  // The Parts link appears once the Parts page has enough listings (admins see it straight away)
  const showParts = partsLive || !!profile?.is_admin || isActive("/parts");
  const activeClass = (path: string) => (isActive(path) ? "text-ink font-semibold" : "");
  const mobileLinkClass =
    "block text-stone-700 hover:text-ink py-3 px-3 rounded-lg text-[15px] font-medium hover:bg-stone-100 transition-colors";

  const unreadBadge =
    unread > 0 ? (
      <span className="ml-1.5 inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-fresh-300 text-brand-900 text-[11px] font-bold">
        {unread}
      </span>
    ) : null;

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white border-b border-stone-200/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 md:h-[72px]">
          <Link href={user ? "/cars" : "/"} className="flex items-center shrink-0">
            <img src="/logo.svg" alt="NamBuyer – Cars at Better Value" className="h-10 md:h-14 w-auto" />
          </Link>

          <div className="hidden md:flex items-center gap-3">
            <Link href="/cars" className={`${centerLink} ${activeClass("/cars")}`} aria-current={isActive("/cars") ? "page" : undefined}>
              Browse cars
            </Link>
            {showParts && (
              <Link href="/parts" className={`${centerLink} ${activeClass("/parts")}`} aria-current={isActive("/parts") ? "page" : undefined}>
                Parts
              </Link>
            )}
            {user ? (
              <>
                {profile?.is_admin && (
                  <Link href="/admin" className="text-sm font-medium text-stone-600 hover:text-ink px-2">
                    Admin
                  </Link>
                )}
                <Link href="/messages" className={`${centerLink} ${activeClass("/messages")} inline-flex items-center`}>
                  Messages
                  {unreadBadge}
                </Link>
                <Link
                  href="/notifications"
                  className="relative p-2 rounded-lg text-stone-600 hover:text-ink hover:bg-stone-100"
                  aria-label={`Notifications${unreadNotifs ? ` (${unreadNotifs} new)` : ""}`}
                >
                  <Bell className="w-5 h-5" />
                  {unreadNotifs > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-5 h-5 px-1 rounded-full bg-fresh-300 text-brand-900 text-[11px] font-bold flex items-center justify-center">
                      {unreadNotifs > 9 ? "9+" : unreadNotifs}
                    </span>
                  )}
                </Link>
                <Link
                  href="/account"
                  className="px-5 py-2.5 rounded-xl border border-stone-300 text-sm font-semibold text-ink hover:bg-stone-50 transition-colors"
                >
                  My Account
                </Link>
                <button onClick={handleLogout} className="text-sm font-medium text-stone-500 hover:text-ink px-2">
                  Log out
                </button>
              </>
            ) : (
              <Link
                href={hasAccount ? "/login" : "/signup"}
                className="px-5 py-2.5 rounded-xl border border-stone-300 text-sm font-semibold text-ink hover:bg-stone-50 transition-colors"
              >
                {hasAccount ? "Log in" : "Sign up"}
              </Link>
            )}
            <Link
              href="/sell"
              className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition-colors"
            >
              Sell Your Car
            </Link>
          </div>

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden -mr-1.5 w-11 h-11 flex items-center justify-center rounded-lg text-stone-700 hover:bg-stone-100"
            aria-label="Menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div
          aria-hidden
          className="md:hidden fixed inset-x-0 top-16 bottom-0 bg-ink/40"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
      {mobileMenuOpen && (
        <div className="md:hidden relative bg-white border-t border-stone-200 shadow-lg max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain">
          <div
            className="px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] space-y-0.5"
            onClick={() => setMobileMenuOpen(false)}
          >
            <Link href="/cars" className={`${mobileLinkClass} ${isActive("/cars") ? "bg-stone-100 text-ink" : ""}`}>
              Browse cars
            </Link>
            {showParts && (
              <Link href="/parts" className={`${mobileLinkClass} ${isActive("/parts") ? "bg-stone-100 text-ink" : ""}`}>
                Car parts
              </Link>
            )}
            {user ? (
              <>
                <Link href="/messages" className={`${mobileLinkClass} flex items-center`}>
                  Messages
                  {unreadBadge}
                </Link>
                <Link href="/notifications" className={`${mobileLinkClass} flex items-center`}>
                  Notifications
                  {unreadNotifs > 0 && (
                    <span className="ml-1.5 inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-fresh-300 text-brand-900 text-[11px] font-bold">
                      {unreadNotifs}
                    </span>
                  )}
                </Link>
                <Link href="/account" className={mobileLinkClass}>
                  My Account
                </Link>
                {profile?.is_admin && (
                  <Link href="/admin" className={mobileLinkClass}>
                    Admin
                  </Link>
                )}
                <button onClick={handleLogout} className={`${mobileLinkClass} w-full text-left`}>
                  Log out
                </button>
              </>
            ) : (
              <Link href={hasAccount ? "/login" : "/signup"} className={mobileLinkClass}>
                {hasAccount ? "Log in" : "Sign up"}
              </Link>
            )}
            <Link
              href="/sell"
              className="block bg-brand-600 text-white px-5 py-3.5 rounded-xl text-[15px] font-semibold text-center mt-3"
            >
              Sell Your Car
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}
