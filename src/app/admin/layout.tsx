"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/useAuth";
import AdminSidebar from "@/components/AdminSidebar";
import { isSigningOut } from "@/lib/signOut";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { user, profile, loading } = useAuth();

  useEffect(() => {
    if (!loading && !user && !isSigningOut()) router.replace("/login?next=/admin");
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <div className="text-stone-400">Loading...</div>
      </div>
    );
  }

  if (!profile?.is_admin) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-stone-50 gap-2 px-4 text-center">
        <p className="text-stone-700 font-medium">You don&apos;t have admin access.</p>
        <Link href="/" className="text-brand-600 text-sm">
          Back to NamBuyer
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-stone-50">
      <AdminSidebar />
      <main className="flex-1 min-w-0 p-4 sm:p-6 md:p-8 overflow-auto">{children}</main>
    </div>
  );
}
