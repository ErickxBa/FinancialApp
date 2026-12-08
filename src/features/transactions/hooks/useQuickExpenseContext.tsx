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
import { fetchAccounts } from "@/features/accounts/services/accountService";
import type { Account } from "@/features/accounts/types";
import {
  buildDefaultPreviewCategories,
  fetchCategories,
} from "@/features/budget/services/budgetService";
import type { BudgetCategory } from "@/features/budget/types";
import {
  logQuickExpense,
  undoExpenseTransaction,
} from "@/features/transactions/services/transactionService";
import {
  applyExpenseToState,
  revertExpenseFromState,
} from "@/features/transactions/utils/undoLogic";
import {
  UNDO_WINDOW_MS,
  type ExpenseTransaction,
  type PendingUndoEntry,
  type QuickExpenseFormInput,
} from "@/features/transactions/types";
import { roundCurrency } from "@/shared/utils/math";

export const PREVIEW_ACCOUNTS_KEY = "financialapp_preview_accounts_v1";
export const PREVIEW_TRANSACTIONS_KEY = "financialapp_preview_transactions_v1";

export interface QuickExpensePrefill {
  amount?: number;
  notes?: string;
}

interface QuickExpenseContextValue {
  isModalOpen: boolean;
  prefill: QuickExpensePrefill | null;
  openModal: (prefill?: QuickExpensePrefill) => void;
  closeModal: () => void;
  isScannerOpen: boolean;
  openScanner: () => void;
  closeScanner: () => void;
  accounts: Account[];
  categories: BudgetCategory[];
  activeUndo: PendingUndoEntry | null;
  undoSecondsLeft: number;
  undoNotice: string | null;
  refreshCounter: number;
  notifyDataChanged: () => void;
  submitExpense: (
    input: QuickExpenseFormInput,
    labelOverride?: string
  ) => Promise<void>;
  executeUndo: () => Promise<void>;
  dismissUndo: () => void;
}

const QuickExpenseContext = createContext<QuickExpenseContextValue | null>(
  null
);

function buildFallbackPreviewAccounts(userId: string): Account[] {
  const now = new Date().toISOString();
  return [
    {
      id: "preview-pichincha",
      userId,
      name: "Cuenta Principal",
      accountType: "CHECKING",
      institution: "Banco Pichincha",
      balance: 265,
      interbankFee: 0.41,
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "preview-deuna",
      userId,
      name: "Deuna! Pagos",
      accountType: "DIGITAL_WALLET",
      institution: "Deuna!",
      balance: 75,
      interbankFee: 0,
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "preview-cash",
      userId,
      name: "Billetera Efectivo",
      accountType: "CASH",
      institution: "Efectivo",
      balance: 50,
      interbankFee: 0,
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function QuickExpenseProvider({
  userId,
  supabaseConfigured,
  children,
}: {
  userId: string;
  supabaseConfigured: boolean;
  children: ReactNode;
}) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [prefill, setPrefill] = useState<QuickExpensePrefill | null>(null);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<BudgetCategory[]>([]);
  const [activeUndo, setActiveUndo] = useState<PendingUndoEntry | null>(null);
  const [undoSecondsLeft, setUndoSecondsLeft] = useState(5);
  const [undoNotice, setUndoNotice] = useState<string | null>(null);
  const [refreshCounter, setRefreshCounter] = useState(0);

  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(
    null
  );

  const clearUndoTimers = useCallback(() => {
    if (undoTimerRef.current) {
      clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
  }, []);

  const loadFormOptions = useCallback(async () => {
    if (!supabaseConfigured) {
      const savedAccounts = window.localStorage.getItem(PREVIEW_ACCOUNTS_KEY);
      if (savedAccounts) {
        setAccounts(JSON.parse(savedAccounts) as Account[]);
      } else {
        const seeded = buildFallbackPreviewAccounts(userId);
        window.localStorage.setItem(
          PREVIEW_ACCOUNTS_KEY,
          JSON.stringify(seeded)
        );
        setAccounts(seeded);
      }
      setCategories(buildDefaultPreviewCategories(userId));
      return;
    }

    try {
      const [fetchedAccounts, fetchedCategories] = await Promise.all([
        fetchAccounts(),
        fetchCategories(),
      ]);
      setAccounts(fetchedAccounts);
      setCategories(fetchedCategories);
    } catch {
      // Non-fatal; individual views surface data errors.
    }
  }, [supabaseConfigured, userId]);

  useEffect(() => {
    void loadFormOptions();
  }, [loadFormOptions, refreshCounter]);

  useEffect(() => {
    return () => clearUndoTimers();
  }, [clearUndoTimers]);

  const notifyDataChanged = useCallback(() => {
    setRefreshCounter((prev) => prev + 1);
  }, []);

  const startUndoWindow = useCallback(
    (entry: PendingUndoEntry) => {
      clearUndoTimers();
      setUndoNotice(null);
      setActiveUndo(entry);
      setUndoSecondsLeft(Math.ceil(UNDO_WINDOW_MS / 1000));

      countdownIntervalRef.current = setInterval(() => {
        const remainingMs = entry.expiresAtMs - Date.now();
        if (remainingMs <= 0) {
          setUndoSecondsLeft(0);
        } else {
          setUndoSecondsLeft(Math.ceil(remainingMs / 1000));
        }
      }, 250);

      undoTimerRef.current = setTimeout(() => {
        clearUndoTimers();
        setActiveUndo(null);
      }, UNDO_WINDOW_MS);
    },
    [clearUndoTimers]
  );

  const submitExpense = useCallback(
    async (input: QuickExpenseFormInput, labelOverride?: string) => {
      const normalizedAmount = roundCurrency(input.amount);
      const description =
        labelOverride?.trim() ||
        input.description?.trim() ||
        categories.find((c) => c.id === input.categoryId)?.name ||
        "Gasto rápido";

      if (!supabaseConfigured) {
        const rawAccounts = window.localStorage.getItem(PREVIEW_ACCOUNTS_KEY);
        const currentAccounts: Account[] = rawAccounts
          ? (JSON.parse(rawAccounts) as Account[])
          : buildFallbackPreviewAccounts(userId);
        const targetAcc = currentAccounts.find((a) => a.id === input.accountId);
        if (!targetAcc) {
          throw new Error("Cuenta seleccionada no encontrada.");
        }
        if (targetAcc.balance < normalizedAmount) {
          throw new Error("Saldo insuficiente en la cuenta seleccionada.");
        }

        const rawTx = window.localStorage.getItem(PREVIEW_TRANSACTIONS_KEY);
        const currentTx: ExpenseTransaction[] = rawTx
          ? (JSON.parse(rawTx) as ExpenseTransaction[])
          : [];

        const newTx: ExpenseTransaction = {
          id: `preview-exp-${crypto.randomUUID()}`,
          userId,
          accountId: input.accountId,
          categoryId: input.categoryId,
          transactionType: "EXPENSE",
          amount: normalizedAmount,
          feeAmount: 0,
          description,
          notes: input.notes?.trim() || null,
          occurredAt: new Date().toISOString(),
        };

        const updated = applyExpenseToState(currentAccounts, currentTx, newTx);
        window.localStorage.setItem(
          PREVIEW_ACCOUNTS_KEY,
          JSON.stringify(updated.accounts)
        );
        window.localStorage.setItem(
          PREVIEW_TRANSACTIONS_KEY,
          JSON.stringify(updated.transactions)
        );
        setAccounts(updated.accounts);
        notifyDataChanged();

        startUndoWindow({
          transactionId: newTx.id,
          accountId: newTx.accountId,
          label: description,
          amount: normalizedAmount,
          expiresAtMs: Date.now() + UNDO_WINDOW_MS,
        });
        return;
      }

      const created = await logQuickExpense({
        ...input,
        description,
      });
      notifyDataChanged();

      startUndoWindow({
        transactionId: created.id,
        accountId: created.accountId,
        label: description,
        amount: created.amount,
        expiresAtMs: Date.now() + UNDO_WINDOW_MS,
      });
    },
    [
      categories,
      notifyDataChanged,
      startUndoWindow,
      supabaseConfigured,
      userId,
    ]
  );

  const executeUndo = useCallback(async () => {
    if (!activeUndo) {
      return;
    }
    const pending = activeUndo;
    clearUndoTimers();
    setActiveUndo(null);

    if (!supabaseConfigured) {
      const rawAccounts = window.localStorage.getItem(PREVIEW_ACCOUNTS_KEY);
      const rawTx = window.localStorage.getItem(PREVIEW_TRANSACTIONS_KEY);
      const currentAccounts: Account[] = rawAccounts
        ? (JSON.parse(rawAccounts) as Account[])
        : [];
      const currentTx: ExpenseTransaction[] = rawTx
        ? (JSON.parse(rawTx) as ExpenseTransaction[])
        : [];

      const reverted = revertExpenseFromState(
        currentAccounts,
        currentTx,
        pending.transactionId
      );
      window.localStorage.setItem(
        PREVIEW_ACCOUNTS_KEY,
        JSON.stringify(reverted.accounts)
      );
      window.localStorage.setItem(
        PREVIEW_TRANSACTIONS_KEY,
        JSON.stringify(reverted.transactions)
      );
      setAccounts(reverted.accounts);
      notifyDataChanged();
      setUndoNotice("Gasto deshecho y saldo restaurado.");
      setTimeout(() => setUndoNotice(null), 2500);
      return;
    }

    await undoExpenseTransaction(pending.transactionId);
    notifyDataChanged();
    setUndoNotice("Gasto deshecho y saldo restaurado.");
    setTimeout(() => setUndoNotice(null), 2500);
  }, [activeUndo, clearUndoTimers, notifyDataChanged, supabaseConfigured]);

  const dismissUndo = useCallback(() => {
    clearUndoTimers();
    setActiveUndo(null);
  }, [clearUndoTimers]);

  const openModal = useCallback(
    (nextPrefill?: QuickExpensePrefill) => {
      void loadFormOptions();
      setPrefill(nextPrefill ?? null);
      setIsModalOpen(true);
    },
    [loadFormOptions]
  );

  const closeModal = useCallback(() => {
    setIsModalOpen(false);
    setPrefill(null);
  }, []);

  const openScanner = useCallback(() => {
    void loadFormOptions();
    setIsScannerOpen(true);
  }, [loadFormOptions]);

  const closeScanner = useCallback(() => {
    setIsScannerOpen(false);
  }, []);

  const value = useMemo<QuickExpenseContextValue>(
    () => ({
      isModalOpen,
      prefill,
      openModal,
      closeModal,
      isScannerOpen,
      openScanner,
      closeScanner,
      accounts,
      categories,
      activeUndo,
      undoSecondsLeft,
      undoNotice,
      refreshCounter,
      notifyDataChanged,
      submitExpense,
      executeUndo,
      dismissUndo,
    }),
    [
      accounts,
      activeUndo,
      categories,
      closeModal,
      closeScanner,
      dismissUndo,
      executeUndo,
      isModalOpen,
      isScannerOpen,
      notifyDataChanged,
      openModal,
      openScanner,
      prefill,
      refreshCounter,
      submitExpense,
      undoNotice,
      undoSecondsLeft,
    ]
  );

  return (
    <QuickExpenseContext.Provider value={value}>
      {children}
    </QuickExpenseContext.Provider>
  );
}

export function useQuickExpense(): QuickExpenseContextValue {
  const context = useContext(QuickExpenseContext);
  if (!context) {
    throw new Error(
      "useQuickExpense debe usarse dentro de QuickExpenseProvider."
    );
  }
  return context;
}
