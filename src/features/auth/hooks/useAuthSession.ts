"use client";

import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/shared/lib/supabase/client";
import type { AuthUserSummary } from "@/features/auth/types";

export function useAuthSession(
  initialUser: AuthUserSummary | null,
  supabaseConfigured: boolean
) {
  const [user, setUser] = useState<AuthUserSummary | null>(initialUser);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    if (!supabaseConfigured) {
      return;
    }

    const supabase = createSupabaseBrowserClient();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        const metaName = session.user.user_metadata?.full_name;
        setUser({
          id: session.user.id,
          email: session.user.email ?? null,
          fullName: typeof metaName === "string" ? metaName : null,
        });
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [supabaseConfigured]);

  return { user, loading };
}
