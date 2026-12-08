"use client";

import { useEffect, useState } from "react";
import { subscribeToAuthChanges } from "@frontend/lib/supabase-auth.client";
import type { AuthUserSummary } from "@shared/types";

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

    const unsubscribe = subscribeToAuthChanges((nextUser) => {
      setUser(nextUser);
      setLoading(false);
    });

    return unsubscribe;
  }, [supabaseConfigured]);

  return { user, loading };
}
