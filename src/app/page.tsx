import { getSupabaseEnv } from "@backend/config/env";
import { createSupabaseServerClient } from "@backend/repositories/supabase.server";
import { AuthGuard } from "@frontend/features/auth/AuthGuard";
import { BudgetDashboard } from "@frontend/features/budget/BudgetDashboard";
import type { AuthUserSummary } from "@shared/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { isConfigured } = getSupabaseEnv();
  let initialUser: AuthUserSummary | null = null;

  if (isConfigured) {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const metaName = user.user_metadata?.full_name;
      initialUser = {
        id: user.id,
        email: user.email ?? null,
        fullName: typeof metaName === "string" ? metaName : null,
      };
    }
  }

  const effectiveUserId = initialUser?.id ?? "local-preview";

  return (
    <AuthGuard initialUser={initialUser} supabaseConfigured={isConfigured}>
      <BudgetDashboard
        userId={effectiveUserId}
        supabaseConfigured={isConfigured}
      />
    </AuthGuard>
  );
}
