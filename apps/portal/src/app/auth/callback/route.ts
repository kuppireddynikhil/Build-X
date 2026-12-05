import { createClient } from "@buildx/db/server";
import { type NextRequest, NextResponse } from "next/server";
import { safeNext } from "@/lib/safe-next";

/** OAuth (PKCE) callback: exchanges ?code for a session cookie. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));
  const providerError = searchParams.get("error_description");
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
  }
  const reason = providerError?.toLowerCase().includes("domain") ? "domain" : "auth";
  return NextResponse.redirect(`${origin}/login?error=${reason}`);
}
