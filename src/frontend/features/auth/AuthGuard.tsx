"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@frontend/components/layout/AppShell";
import { QuickPinGate } from "@frontend/features/auth/QuickPinGate";
import { FastExpenseModal } from "@frontend/features/transactions/FastExpenseModal";
import { ReceiptScannerModal } from "@frontend/features/transactions/ReceiptScannerModal";
import { UndoToast } from "@frontend/features/transactions/UndoToast";
import { useAuthSession } from "@frontend/hooks/useAuthSession";
import {
  getPinRecord,
  isSessionUnlocked,
  setSessionUnlocked,
} from "@frontend/lib/pin-crypto";
import { signOutUser } from "@frontend/lib/supabase-auth.client";
import {
  QuickExpenseProvider,
  useQuickExpense,
} from "@frontend/providers/QuickExpenseProvider";
import type { AuthUserSummary, StoredPinRecord } from "@shared/types";

interface AuthGuardProps {
  initialUser: AuthUserSummary | null;
  supabaseConfigured: boolean;
  children: ReactNode;
}

function AuthenticatedShell({
  userEmail,
  onLockApp,
  onSignOut,
  children,
}: {
  userEmail: string | null;
  onLockApp: () => void;
  onSignOut?: () => void;
  children: ReactNode;
}) {
  const { openModal } = useQuickExpense();

  return (
    <>
      <AppShell
        userEmail={userEmail}
        onLockApp={onLockApp}
        onSignOut={onSignOut}
        onQuickExpenseClick={() => openModal()}
      >
        {children}
      </AppShell>
      <FastExpenseModal />
      <ReceiptScannerModal />
      <UndoToast />
    </>
  );
}

export function AuthGuard({
  initialUser,
  supabaseConfigured,
  children,
}: AuthGuardProps) {
  const router = useRouter();
  const { user, loading } = useAuthSession(initialUser, supabaseConfigured);
  const [pinReady, setPinReady] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [pinRecord, setPinRecord] = useState<StoredPinRecord | null>(null);

  const effectiveUserId =
    user?.id ?? (supabaseConfigured ? null : "local-preview");

  useEffect(() => {
    if (supabaseConfigured && !loading && !user) {
      router.replace("/login");
    }
  }, [loading, router, supabaseConfigured, user]);

  useEffect(() => {
    if (!effectiveUserId) {
      return;
    }
    const stored = getPinRecord(effectiveUserId);
    setPinRecord(stored);
    setUnlocked(Boolean(stored && isSessionUnlocked(effectiveUserId)));
    setPinReady(true);
  }, [effectiveUserId]);

  const handleLockApp = useCallback(() => {
    if (!effectiveUserId) {
      return;
    }
    setSessionUnlocked(effectiveUserId, false);
    setPinRecord(getPinRecord(effectiveUserId));
    setUnlocked(false);
  }, [effectiveUserId]);

  const handleSignOut = useCallback(async () => {
    if (effectiveUserId) {
      setSessionUnlocked(effectiveUserId, false);
    }
    if (supabaseConfigured) {
      await signOutUser();
    }
    router.replace("/login");
    router.refresh();
  }, [effectiveUserId, router, supabaseConfigured]);

  if (supabaseConfigured && !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-ink-muted">
        Verificando sesión...
      </div>
    );
  }

  if (!pinReady || !effectiveUserId) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-ink-muted">
        Cargando seguridad...
      </div>
    );
  }

  if (!unlocked) {
    return (
      <QuickPinGate
        userId={effectiveUserId}
        userEmail={user?.email ?? "Vista previa local"}
        existingRecord={pinRecord}
        onUnlocked={() => {
          setPinRecord(getPinRecord(effectiveUserId));
          setUnlocked(true);
        }}
        onSignOut={handleSignOut}
      />
    );
  }

  return (
    <QuickExpenseProvider
      userId={effectiveUserId}
      supabaseConfigured={supabaseConfigured}
    >
      <AuthenticatedShell
        userEmail={user?.email ?? null}
        onLockApp={handleLockApp}
        onSignOut={supabaseConfigured ? handleSignOut : undefined}
      >
        {children}
      </AuthenticatedShell>
    </QuickExpenseProvider>
  );
}
