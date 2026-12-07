"use client";

import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseEnv } from "@/shared/lib/env";

export function createSupabaseBrowserClient() {
  const { url, anonKey } = getSupabaseEnv();
  return createBrowserClient(url, anonKey);
}
