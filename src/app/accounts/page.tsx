import { getSupabaseEnv } from "@backend/config/env";
import { createSupabaseServerClient } from "@backend/repositories/supabase.server";
import { AccountsWorkspace } from "@frontend/features/accounts/AccountsWorkspace";
import { AuthGuard } from "@frontend/features/auth/AuthGuard";
import type { AuthUserSummary } from "@shared/types";

export const dynamic = "force-dynamic";

export default async function AccountsPage() {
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
      <AccountsWorkspace
        userId={effectiveUserId}
        supabaseConfigured={isConfigured}
      />
    </AuthGuard>
  );
}
