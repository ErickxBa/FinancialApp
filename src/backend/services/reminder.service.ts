import { accountRepository } from "@backend/repositories/account.repository";
import { budgetRepository } from "@backend/repositories/budget.repository";
import { reminderRepository } from "@backend/repositories/reminder.repository";
import type {
  PayReminderExecutionResult,
  RecurringReminder,
  ReminderFormInput,
} from "@shared/types";

export const reminderService = {
  async listReminders(seedIfEmpty: boolean): Promise<RecurringReminder[]> {
    let list = await reminderRepository.listActive();
    if (seedIfEmpty && list.length === 0) {
      const [categories, accounts] = await Promise.all([
        budgetRepository.listCategories(),
        accountRepository.listActive(),
      ]);
      if (categories.length > 0) {
        list = await reminderRepository.seedDefaultsIfEmpty(
          categories,
          accounts[0]?.id ?? null
        );
      }
    }
    return list;
  },

  async createReminder(input: ReminderFormInput): Promise<RecurringReminder> {
    return reminderRepository.create(input);
  },

  async updateReminder(
    reminderId: string,
    input: ReminderFormInput
  ): Promise<RecurringReminder> {
    return reminderRepository.update(reminderId, input);
  },

  async deleteReminder(reminderId: string): Promise<void> {
    return reminderRepository.remove(reminderId);
  },

  async markAsPaid(
    reminderId: string,
    accountId: string | null
  ): Promise<PayReminderExecutionResult> {
    return reminderRepository.payReminderRpc(reminderId, accountId);
  },
};
