"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { useAuth } from "@/lib/useAuth";
import { authHref, useHasAccount } from "@/lib/accountMemory";
import { isSigningOut } from "@/lib/signOut";
import { Profile } from "@/types";

/**
 * Renders children only for logged-in users. Everyone else is sent to sign up
 * (new visitors) or log in (returning visitors). `asSeller` uses the seller sign-up.
 */
export default function RequireLogin({
  children,
  asSeller = false,
}: {
  children: (user: User, profile: Profile | null) => React.ReactNode;
  asSeller?: boolean;
}) {
  const { user, profile, loading } = useAuth();
  const hasAccount = useHasAccount();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user && !isSigningOut()) {
      router.replace(authHref(hasAccount, pathname, asSeller));
    }
  }, [loading, user, router, pathname, hasAccount, asSeller]);

  if (loading || !user) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-stone-400">Loading...</p>
      </div>
    );
  }

  return <>{children(user, profile)}</>;
}
