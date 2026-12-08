import type { ReminderCountdown } from "@/features/budget/reminderTypes";
import { clamp } from "@/shared/utils/math";

function formatIsoDateUtc(year: number, monthIndex: number, day: number): string {
  const mm = String(monthIndex + 1).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${year}-${mm}-${dd}`;
}

export function buildDateForMonth(
  year: number,
  monthIndex: number,
  preferredDueDay: number
): string {
  const lastDayOfMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const clampedDay = clamp(Math.floor(preferredDueDay), 1, lastDayOfMonth);
  return formatIsoDateUtc(year, monthIndex, clampedDay);
}

export function advanceNextDueDate(
  currentDueDateIso: string,
  preferredDueDay?: number
): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(currentDueDateIso.trim());
  if (!match) {
    throw new Error("Formato de fecha inválido.");
  }

  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const currentDay = Number(match[3]);
  const targetDay = preferredDueDay ?? currentDay;

  const nextMonthDate = new Date(Date.UTC(year, monthIndex + 1, 1));
  return buildDateForMonth(
    nextMonthDate.getUTCFullYear(),
    nextMonthDate.getUTCMonth(),
    targetDay
  );
}

export function getReminderCountdown(
  nextDueDateIso: string,
  referenceDate: Date = new Date()
): ReminderCountdown {
  const todayUtcMs = Date.UTC(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const dueUtcMs = Date.parse(`${nextDueDateIso}T00:00:00Z`);

  if (!Number.isFinite(dueUtcMs)) {
    return {
      daysRemaining: 0,
      status: "UPCOMING",
      badgeLabel: nextDueDateIso,
    };
  }

  const daysRemaining = Math.round(
    (dueUtcMs - todayUtcMs) / (1000 * 60 * 60 * 24)
  );

  if (daysRemaining < 0) {
    const overdue = Math.abs(daysRemaining);
    return {
      daysRemaining,
      status: "OVERDUE",
      badgeLabel:
        overdue === 1
          ? "Vencido hace 1 día"
          : `Vencido hace ${overdue} días`,
    };
  }

  if (daysRemaining === 0) {
    return {
      daysRemaining: 0,
      status: "DUE_TODAY",
      badgeLabel: "Vence hoy",
    };
  }

  if (daysRemaining <= 5) {
    return {
      daysRemaining,
      status: "DUE_SOON",
      badgeLabel:
        daysRemaining === 1
          ? "Vence mañana"
          : `Vence en ${daysRemaining} días`,
    };
  }

  return {
    daysRemaining,
    status: "UPCOMING",
    badgeLabel: `En ${daysRemaining} días (${nextDueDateIso})`,
  };
}
