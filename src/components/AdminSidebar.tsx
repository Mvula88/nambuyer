"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOutToHome } from "@/lib/signOut";
import { BadgeCheck, Flag, PencilLine, Recycle, Wallet, Wrench } from "lucide-react";

const navItems = [
  {
    label: "Dashboard",
    href: "/admin",
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
      </svg>
    ),
  },
  {
    label: "Listings",
    href: "/admin/listings",
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
      </svg>
    ),
  },
  { label: "Seller requests", href: "/admin/requests", icon: <PencilLine className="w-5 h-5" strokeWidth={1.5} /> },
  { label: "Parts", href: "/admin/parts", icon: <Wrench className="w-5 h-5" strokeWidth={1.5} /> },
  { label: "Scrap cars", href: "/admin/scrap", icon: <Recycle className="w-5 h-5" strokeWidth={1.5} /> },
  { label: "Reports", href: "/admin/reports", icon: <Flag className="w-5 h-5" strokeWidth={1.5} /> },
  { label: "Payments", href: "/admin/payments", icon: <Wallet className="w-5 h-5" strokeWidth={1.5} /> },
  { label: "Verifications", href: "/admin/verifications", icon: <BadgeCheck className="w-5 h-5" strokeWidth={1.5} /> },
];

export default function AdminSidebar() {
  const pathname = usePathname();

  const handleLogout = async () => {
    await signOutToHome();
  };

  const backIcon = (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
    </svg>
  );
  const signOutIcon = (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
    </svg>
  );

  return (
    // Phones/tablets: compact top bar with a sideways-scrolling tab strip. Desktop (lg): fixed-width sidebar.
    <aside className="w-full lg:w-64 shrink-0 bg-white text-stone-900 lg:min-h-screen flex flex-col border-b lg:border-b-0 lg:border-r border-stone-200">
      <div className="px-4 py-3 lg:p-5 lg:border-b border-stone-200 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <img src="/logo.svg" alt="NamBuyer" className="h-8 w-auto" />
          <p className="text-[11px] text-stone-400">Admin Panel</p>
        </div>
        <div className="flex items-center gap-1 lg:hidden">
          <Link
            href="/"
            aria-label="Back to site"
            className="w-10 h-10 flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 hover:text-stone-900"
          >
            {backIcon}
          </Link>
          <button
            onClick={handleLogout}
            aria-label="Sign out"
            className="w-10 h-10 flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 hover:text-stone-900"
          >
            {signOutIcon}
          </button>
        </div>
      </div>

      <nav className="flex lg:flex-col lg:flex-1 gap-1 overflow-x-auto lg:overflow-visible px-3 pb-3 lg:p-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {navItems.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/admin" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={`shrink-0 whitespace-nowrap flex items-center gap-2 lg:gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? "bg-brand-600 text-white "
                  : "text-stone-500 hover:bg-stone-100 hover:text-stone-900"
              }`}
            >
              {item.icon}
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="hidden lg:block p-3 border-t border-stone-200 space-y-1">
        <Link
          href="/"
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-stone-500 hover:bg-stone-100 hover:text-stone-900 w-full transition-colors"
        >
          {backIcon}
          Back to site
        </Link>
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-stone-500 hover:bg-stone-100 hover:text-stone-900 w-full transition-colors"
        >
          {signOutIcon}
          Sign Out
        </button>
      </div>
    </aside>
  );
}
