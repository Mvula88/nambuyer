"use client";

import Link from "next/link";
import { Suspense, useState, useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Bell, Heart, Menu, Search, SlidersHorizontal, UserRound, X } from "lucide-react";
import { createClient } from "@/lib/supabase-client";
import { useAuth } from "@/lib/useAuth";
import { signOutToHome } from "@/lib/signOut";
import { usePartsLive } from "@/lib/usePartsLive";
import { conditionFilters } from "@/lib/utils";
import HolidayBanner, { holidayBannerHeight, useHolidayBanner } from "@/components/HolidayBanner";

const priceSteps = [20000, 50000, 100000, 150000, 250000, 400000];

/** Rounded search bar: make or model, condition, max price. Sends you to Browse cars. */
function SearchPill({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const pathname = usePathname();
  const onCars = pathname === "/cars";
  const [q, setQ] = useState(onCars ? params.get("q") || "" : "");
  const [type, setType] = useState(onCars ? params.get("type") || "" : "");
  const [max, setMax] = useState(onCars ? params.get("max") || "" : "");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams(onCars ? params.toString() : "");
    const put = (k: string, v: string) => (v.trim() ? next.set(k, v.trim()) : next.delete(k));
    put("q", q);
    put("type", type);
    put("max", max);
    router.push(`/cars${next.toString() ? `?${next}` : ""}`);
  };

  const field = "block w-full border-0 bg-transparent p-0 text-[15px] font-normal text-ink placeholder-stone-500 focus:outline-none focus:ring-0";

  if (compact) {
    return (
      <form onSubmit={submit} role="search" className="flex items-center gap-1 rounded-full border border-stone-200 bg-white pl-1.5 pr-1.5 py-1.5 shadow-[0_3px_14px_rgba(0,0,0,0.10)]">
        <button type="submit" aria-label="Search" className="shrink-0 w-11 h-11 flex items-center justify-center rounded-full text-ink">
          <Search className="w-5 h-5" strokeWidth={2.25} />
        </button>
        <label className="sr-only" htmlFor="nav-search-m">Search cars</label>
        <input
          id="nav-search-m"
          type="search"
          enterKeyHint="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search make, model or town"
          className={`${field} min-w-0 flex-1`}
        />
        <Link
          href={`/cars?${new URLSearchParams({ ...(onCars ? Object.fromEntries(params) : {}), filters: "1" })}`}
          aria-label="Filters"
          className="shrink-0 w-11 h-11 flex items-center justify-center rounded-full border border-stone-200 text-ink"
        >
          <SlidersHorizontal className="w-5 h-5" />
        </Link>
      </form>
    );
  }

  return (
    <form onSubmit={submit} role="search" className="flex items-center rounded-full border border-stone-300 bg-white py-1.5 pr-1.5 shadow-[0_2px_10px_rgba(0,0,0,0.08)]">
      <label className="flex-1 min-w-0 px-6 text-[13px] font-bold text-ink">
        Make or model
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. Hilux, Polo" className={field} />
      </label>
      <label className="w-40 shrink-0 border-l border-stone-200 px-5 text-[13px] font-bold text-ink">
        Condition
        <select value={type} onChange={(e) => setType(e.target.value)} className={`${field} cursor-pointer ${type ? "" : "text-stone-500"}`}>
          <option value="">Any condition</option>
          {conditionFilters.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
      </label>
      <label className="w-36 shrink-0 border-l border-stone-200 px-5 text-[13px] font-bold text-ink">
        Max price
        <select value={max} onChange={(e) => setMax(e.target.value)} className={`${field} cursor-pointer ${max ? "" : "text-stone-500"}`}>
          <option value="">Any price</option>
          {priceSteps.map((p) => (
            <option key={p} value={p}>N${p.toLocaleString("en-US")}</option>
          ))}
        </select>
      </label>
      <button type="submit" aria-label="Search cars" className="shrink-0 w-12 h-12 rounded-full bg-brand-600 hover:bg-brand-700 text-white flex items-center justify-center transition-colors">
        <Search className="w-5 h-5" strokeWidth={2.5} />
      </button>
    </form>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const [accountOpen, setAccountOpen] = useState(false);
  const { user, profile } = useAuth();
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
    setAccountOpen(false);
    await signOutToHome();
  };

  // Close the account menu on Escape or a click outside it
  useEffect(() => {
    if (!accountOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setAccountOpen(false);
    const onClick = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest("[data-account-menu]")) setAccountOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
    };
  }, [accountOpen]);

  // Highlight the menu item for the page you're on, so it's clear where you are
  const isActive = (path: string) => pathname === path || pathname.startsWith(`${path}/`);
  // The Parts link appears once the Parts page has enough listings (admins see it straight away)
  const showParts = partsLive || !!profile?.is_admin || isActive("/parts");
  // Not on the sell form: the banner only points there
  const banner = useHolidayBanner(isActive("/sell"));
  // Home and Browse cars show the search bar on phones too
  const mobileSearch = pathname === "/" || pathname === "/cars";
  const menuItem = "flex items-center justify-between px-4 py-3 text-[15px] text-ink hover:bg-stone-100 transition-colors";
  const mobileLinkClass =
    "flex items-center text-stone-700 hover:text-ink py-3 px-3 rounded-lg text-[15px] font-medium hover:bg-stone-100 transition-colors";
  const badge = (n: number) =>
    n > 0 ? (
      <span className="ml-1.5 inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-brand-600 text-white text-[11px] font-bold">
        {n > 9 ? "9+" : n}
      </span>
    ) : null;

  const menuLinks = (
    <>
      <Link href="/cars" className={menuItem}>Browse cars</Link>
      {showParts && <Link href="/parts" className={`${menuItem} lg:hidden`}>Car parts</Link>}
      {user ? (
        <>
          <Link href="/messages" className={menuItem}>Messages {badge(unread)}</Link>
          <Link href="/notifications" className={menuItem}>Notifications {badge(unreadNotifs)}</Link>
          <Link href="/account/saved" className={menuItem}>Saved cars</Link>
          <Link href="/account" className={menuItem}>My account</Link>
          {profile?.is_admin && <Link href="/admin" className={menuItem}>Admin</Link>}
          <div className="my-1 border-t border-stone-200" />
          <button onClick={handleLogout} className={`${menuItem} w-full text-left`}>Log out</button>
        </>
      ) : (
        <>
          <div className="my-1 border-t border-stone-200" />
          <Link href="/login" className={`${menuItem} font-semibold`}>Log in</Link>
          <Link href="/signup" className={menuItem}>Sign up</Link>
        </>
      )}
    </>
  );

  return (
    <>
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white border-b border-stone-200">
      {banner && <HolidayBanner />}
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between gap-4 h-16 md:h-20">
          <Link href={user ? "/cars" : "/"} className="flex items-center shrink-0">
            <img src="/logo.svg" alt="NamBuyer – Cars at Better Value" className="h-9 md:h-12 w-auto" />
          </Link>

          <div className="hidden lg:block flex-1 max-w-[640px]">
            <Suspense>
              <SearchPill />
            </Suspense>
          </div>

          <div className="hidden md:flex items-center gap-1">
            {showParts && (
              <Link
                href="/parts"
                className={`hidden lg:inline-flex px-4 py-3 rounded-full text-[15px] font-semibold text-ink hover:bg-stone-100 transition-colors ${isActive("/parts") ? "bg-stone-100" : ""}`}
              >
                Car parts
              </Link>
            )}
            <Link
              href="/sell"
              className={`px-4 py-3 rounded-full text-[15px] font-semibold text-ink hover:bg-stone-100 transition-colors ${isActive("/sell") ? "bg-stone-100" : ""}`}
            >
              Sell your car
            </Link>
            {user && (
              <Link
                href="/notifications"
                className="relative w-11 h-11 flex items-center justify-center rounded-full text-ink hover:bg-stone-100"
                aria-label={`Notifications${unreadNotifs ? ` (${unreadNotifs} new)` : ""}`}
              >
                <Bell className="w-5 h-5" />
                {unreadNotifs > 0 && (
                  <span className="absolute top-1 right-1 min-w-5 h-5 px-1 rounded-full bg-brand-600 text-white text-[11px] font-bold flex items-center justify-center">
                    {unreadNotifs > 9 ? "9+" : unreadNotifs}
                  </span>
                )}
              </Link>
            )}
            <div className="relative ml-1" data-account-menu>
              <button
                type="button"
                onClick={() => setAccountOpen((o) => !o)}
                aria-expanded={accountOpen}
                aria-haspopup="menu"
                aria-label="Menu and account"
                className="relative flex items-center gap-3 rounded-full border border-stone-300 pl-3.5 pr-1.5 py-1.5 hover:shadow-md transition-shadow"
              >
                <Menu className="w-[18px] h-[18px] text-ink" />
                <span className={`w-8 h-8 rounded-full flex items-center justify-center ${user ? "bg-brand-700" : "bg-stone-500"}`}>
                  <UserRound className="w-[18px] h-[18px] text-white" />
                </span>
                {unread > 0 && <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-brand-600 border-2 border-white" aria-hidden />}
              </button>
              {accountOpen && (
                <div role="menu" onClick={() => setAccountOpen(false)} className="absolute right-0 mt-2 w-64 rounded-2xl border border-stone-200 bg-white py-2 shadow-[0_8px_28px_rgba(0,0,0,0.14)] overflow-hidden">
                  {menuLinks}
                </div>
              )}
            </div>
          </div>

          <div className="md:hidden flex items-center gap-1">
          <Link href="/sell" className="px-2.5 py-2.5 text-[15px] font-semibold text-ink">
            Sell your car
          </Link>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="relative flex items-center gap-2 rounded-full border border-stone-300 pl-2.5 pr-1 py-1"
            aria-label="Menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-[18px] h-[18px]" /> : <Menu className="w-[18px] h-[18px]" />}
            <span className={`w-8 h-8 rounded-full flex items-center justify-center ${user ? "bg-brand-700" : "bg-stone-500"}`}>
              <UserRound className="w-[18px] h-[18px] text-white" />
            </span>
            {unread + unreadNotifs > 0 && <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-brand-600 border-2 border-white" aria-hidden />}
          </button>
          </div>
        </div>

        {mobileSearch && (
          <div className="lg:hidden pt-1 pb-3">
            <Suspense>
              <SearchPill compact />
            </Suspense>
          </div>
        )}
      </div>

      {mobileMenuOpen && (
        <div
          aria-hidden
          className={`md:hidden fixed inset-x-0 bottom-0 bg-ink/40 ${banner ? "top-[116px] sm:top-[104px]" : "top-16"}`}
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
      {mobileMenuOpen && (
        <div className={`md:hidden relative bg-white border-t border-stone-200 shadow-lg ${banner ? "max-h-[calc(100dvh-116px)] sm:max-h-[calc(100dvh-104px)]" : "max-h-[calc(100dvh-4rem)]"} overflow-y-auto overscroll-contain`}>
          <div
            className="px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] space-y-0.5"
            onClick={() => setMobileMenuOpen(false)}
          >
            <Link href="/cars" className={`${mobileLinkClass} ${isActive("/cars") ? "bg-stone-100 text-ink" : ""}`}>Browse cars</Link>
            {showParts && (
              <Link href="/parts" className={`${mobileLinkClass} ${isActive("/parts") ? "bg-stone-100 text-ink" : ""}`}>Car parts</Link>
            )}
            {user ? (
              <>
                <Link href="/messages" className={mobileLinkClass}>Messages {badge(unread)}</Link>
                <Link href="/notifications" className={mobileLinkClass}>Notifications {badge(unreadNotifs)}</Link>
                <Link href="/account/saved" className={mobileLinkClass}>
                  <Heart className="w-4 h-4 mr-2" /> Saved cars
                </Link>
                <Link href="/account" className={mobileLinkClass}>My account</Link>
                {profile?.is_admin && <Link href="/admin" className={mobileLinkClass}>Admin</Link>}
                <button onClick={handleLogout} className={`${mobileLinkClass} w-full text-left`}>Log out</button>
              </>
            ) : (
              <>
                <Link href="/login" className={mobileLinkClass}>Log in</Link>
                <Link href="/signup" className={mobileLinkClass}>Sign up</Link>
              </>
            )}
            <Link href="/sell" className="block bg-brand-600 text-white px-5 py-3.5 rounded-xl text-[15px] font-semibold text-center mt-3">
              Sell your car
            </Link>
          </div>
        </div>
      )}
    </nav>
    {/* Keeps the page below the fixed header from sliding under the banner */}
    {banner && <div aria-hidden className={holidayBannerHeight} />}
    </>
  );
}
