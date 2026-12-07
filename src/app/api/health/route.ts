import { NextResponse } from "next/server";
import { getSupabaseEnv } from "@/shared/lib/env";

export const dynamic = "force-dynamic";

export async function GET() {
  const { url, anonKey, isConfigured } = getSupabaseEnv();
  let supabaseReachable: boolean | null = null;

  if (isConfigured) {
    try {
      const response = await fetch(`${url}/rest/v1/`, {
        method: "HEAD",
        headers: {
          apikey: anonKey,
        },
        cache: "no-store",
      });
      supabaseReachable = response.ok || response.status === 401 || response.status === 404;
    } catch {
      supabaseReachable = false;
    }
  }

  return NextResponse.json(
    {
      status: "ok",
      service: "FinancialApp",
      timestamp: new Date().toISOString(),
      supabaseConfigured: isConfigured,
      supabaseReachable,
    },
    { status: 200 }
  );
}
