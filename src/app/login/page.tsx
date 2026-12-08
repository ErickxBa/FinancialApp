import { redirect } from "next/navigation";
import { getSupabaseEnv } from "@backend/config/env";
import { createSupabaseServerClient } from "@backend/repositories/supabase.server";
import { LoginForm } from "@frontend/features/auth/LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const { isConfigured } = getSupabaseEnv();

  if (isConfigured) {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      redirect("/");
    }
  }

  return <LoginForm supabaseConfigured={isConfigured} />;
}
