import { AuthGuard } from "@/features/auth/components/AuthGuard";
import type { AuthUserSummary } from "@/features/auth/types";
import { AccountsWorkspace } from "@/features/accounts/components/AccountsWorkspace";
import { getSupabaseEnv } from "@/shared/lib/env";
import { createSupabaseServerClient } from "@/shared/lib/supabase/server";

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
