"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { PRIVACY_AUTOLOCK_MS } from "@shared/constants/finance.constants";
import { formatCurrency } from "@shared/utils/currency";

export { PRIVACY_AUTOLOCK_MS };

export type AutoLockReason = "inactivity" | "visibility" | null;

interface PrivacyContextValue {
  isPrivacyMasked: boolean;
  lastAutoLockReason: AutoLockReason;
  togglePrivacy: () => void;
  setPrivacyMasked: (masked: boolean) => void;
  formatMoney: (amount: number) => string;
}

const PrivacyContext = createContext<PrivacyContextValue | null>(null);

const ACTIVITY_EVENTS: ReadonlyArray<keyof WindowEventMap> = [
  "mousemove",
  "mousedown",
  "keydown",
  "touchstart",
  "scroll",
  "pointerdown",
];

export function PrivacyProvider({ children }: { children: ReactNode }) {
  const [isPrivacyMasked, setIsPrivacyMasked] = useState(false);
  const [lastAutoLockReason, setLastAutoLockReason] =
    useState<AutoLockReason>(null);
  const inactivityTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearInactivityTimer = useCallback(() => {
    if (inactivityTimerRef.current) {
      clearTimeout(inactivityTimerRef.current);
      inactivityTimerRef.current = null;
    }
  }, []);

  const scheduleAutoLock = useCallback(() => {
    clearInactivityTimer();
    inactivityTimerRef.current = setTimeout(() => {
      setIsPrivacyMasked(true);
      setLastAutoLockReason("inactivity");
    }, PRIVACY_AUTOLOCK_MS);
  }, [clearInactivityTimer]);

  useEffect(() => {
    if (isPrivacyMasked) {
      clearInactivityTimer();
      return;
    }

    scheduleAutoLock();

    const handleUserActivity = () => {
      scheduleAutoLock();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        clearInactivityTimer();
        setIsPrivacyMasked(true);
        setLastAutoLockReason("visibility");
      }
    };

    ACTIVITY_EVENTS.forEach((eventName) => {
      window.addEventListener(eventName, handleUserActivity, { passive: true });
    });
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      clearInactivityTimer();
      ACTIVITY_EVENTS.forEach((eventName) => {
        window.removeEventListener(eventName, handleUserActivity);
      });
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [clearInactivityTimer, isPrivacyMasked, scheduleAutoLock]);

  const setPrivacyMasked = useCallback((masked: boolean) => {
    setIsPrivacyMasked(masked);
    if (!masked) {
      setLastAutoLockReason(null);
    }
  }, []);

  const togglePrivacy = useCallback(() => {
    setIsPrivacyMasked((prev) => {
      const next = !prev;
      if (!next) {
        setLastAutoLockReason(null);
      }
      return next;
    });
  }, []);

  const formatMoney = useCallback(
    (amount: number) => formatCurrency(amount, { masked: isPrivacyMasked }),
    [isPrivacyMasked]
  );

  const value = useMemo<PrivacyContextValue>(
    () => ({
      isPrivacyMasked,
      lastAutoLockReason,
      togglePrivacy,
      setPrivacyMasked,
      formatMoney,
    }),
    [
      formatMoney,
      isPrivacyMasked,
      lastAutoLockReason,
      setPrivacyMasked,
      togglePrivacy,
    ]
  );

  return (
    <PrivacyContext.Provider value={value}>{children}</PrivacyContext.Provider>
  );
}

export function usePrivacyMode(): PrivacyContextValue {
  const context = useContext(PrivacyContext);
  if (!context) {
    throw new Error("usePrivacyMode debe usarse dentro de PrivacyProvider.");
  }
  return context;
}
