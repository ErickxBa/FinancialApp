import { getSupabaseEnv } from "@backend/config/env";

export const healthService = {
  async checkStatus() {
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
        supabaseReachable =
          response.ok || response.status === 401 || response.status === 404;
      } catch {
        supabaseReachable = false;
      }
    }

    return {
      status: "ok",
      service: "FinancialApp",
      timestamp: new Date().toISOString(),
      supabaseConfigured: isConfigured,
      supabaseReachable,
    };
  },
};
