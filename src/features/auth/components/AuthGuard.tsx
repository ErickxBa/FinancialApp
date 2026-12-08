"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuthSession } from "@/features/auth/hooks/useAuthSession";
import { QuickPinGate } from "@/features/auth/components/QuickPinGate";
import {
  getPinRecord,
  isSessionUnlocked,
  setSessionUnlocked,
} from "@/features/auth/services/pinCrypto";
import { signOutUser } from "@/features/auth/services/authService";
import type { AuthUserSummary, StoredPinRecord } from "@/features/auth/types";
import { AppShell } from "@/shared/components/layout/AppShell";
import {
  QuickExpenseProvider,
  useQuickExpense,
} from "@/features/transactions/hooks/useQuickExpenseContext";
import { FastExpenseModal } from "@/features/transactions/components/FastExpenseModal";
import { ReceiptScannerModal } from "@/features/transactions/components/ReceiptScannerModal";
import { UndoToast } from "@/features/transactions/components/UndoToast";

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

  const effectiveUserId = user?.id ?? (supabaseConfigured ? null : "local-preview");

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
