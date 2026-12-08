import { z } from "zod";

const supabaseEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
});

export interface SupabaseEnvConfig {
  url: string;
  anonKey: string;
  isConfigured: boolean;
}

const PLACEHOLDER_URL = "https://your-project-id.supabase.co";
const PLACEHOLDER_ANON_KEY = "your-anon-key";

export function getSupabaseEnv(): SupabaseEnvConfig {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const rawKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

  const parsed = supabaseEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: rawUrl,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: rawKey,
  });

  if (!parsed.success) {
    return {
      url: "https://placeholder.supabase.co",
      anonKey: "placeholder-anon-key",
      isConfigured: false,
    };
  }

  const isPlaceholder =
    parsed.data.NEXT_PUBLIC_SUPABASE_URL === PLACEHOLDER_URL ||
    parsed.data.NEXT_PUBLIC_SUPABASE_URL === "https://placeholder.supabase.co" ||
    parsed.data.NEXT_PUBLIC_SUPABASE_ANON_KEY === PLACEHOLDER_ANON_KEY ||
    parsed.data.NEXT_PUBLIC_SUPABASE_ANON_KEY === "placeholder-anon-key";

  return {
    url: parsed.data.NEXT_PUBLIC_SUPABASE_URL,
    anonKey: parsed.data.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    isConfigured: !isPlaceholder,
  };
}
