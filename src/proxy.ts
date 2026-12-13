import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { supabaseKey, supabaseUrl } from "@/lib/supabase-config";
import { safeNext } from "@/lib/utils";

/**
 * Signed-in visitors have no use for the landing page or the log in / sign up /
 * forgot password pages, so send them on to the cars (or to where ?next= points).
 * /reset-password and /auth/confirm are left alone: a recovery link signs you in
 * and you still need to set the new password there.
 */
export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  // Supabase email links that land on the home page carry their token in the query;
  // let RecoveryRedirect forward those to /auth/confirm.
  if (searchParams.has("token_hash") || searchParams.has("code") || searchParams.has("error_code")) {
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return response;

  let target = "/cars";
  if (pathname !== "/") {
    const asSeller = searchParams.get("as") === "seller";
    target = safeNext(searchParams.get("next"), asSeller ? "/sell" : "/cars");
  }

  const redirect = NextResponse.redirect(new URL(target, request.url));
  // Keep any refreshed session cookies
  response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
  return redirect;
}

export const config = {
  matcher: ["/", "/login", "/signup", "/forgot-password"],
};
