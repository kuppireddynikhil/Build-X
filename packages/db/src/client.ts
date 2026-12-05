"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./database.types";
import { authCookieOptions } from "./config";

let browserClient: ReturnType<typeof createBrowserClient<Database>> | undefined;

/** Browser client (singleton). Uses the publishable key; RLS applies. */
export function createClient() {
  browserClient ??= createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { cookieOptions: authCookieOptions() },
  );
  return browserClient;
}
