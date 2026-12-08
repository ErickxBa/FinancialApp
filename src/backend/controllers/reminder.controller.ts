import {
  payReminderBodySchema,
  reminderFormSchema,
} from "@backend/schemas/reminder.schema";
import { reminderService } from "@backend/services/reminder.service";
import {
  handleControllerError,
  jsonOk,
  parseJsonBody,
} from "@backend/controllers/http.utils";

export const reminderController = {
  async list(request: Request) {
    try {
      const url = new URL(request.url);
      const seedIfEmpty = url.searchParams.get("seed") === "1";
      const reminders = await reminderService.listReminders(seedIfEmpty);
      return jsonOk({ reminders });
    } catch (err) {
      return handleControllerError(err);
    }
  },

  async create(request: Request) {
    try {
      const body = await parseJsonBody(request);
      const input = reminderFormSchema.parse(body);
      const created = await reminderService.createReminder(input);
      return jsonOk(created, 201);
    } catch (err) {
      return handleControllerError(err);
    }
  },

  async update(request: Request, reminderId: string) {
    try {
      const body = await parseJsonBody(request);
      const input = reminderFormSchema.parse(body);
      const updated = await reminderService.updateReminder(reminderId, input);
      return jsonOk(updated);
    } catch (err) {
      return handleControllerError(err);
    }
  },

  async remove(reminderId: string) {
    try {
      await reminderService.deleteReminder(reminderId);
      return jsonOk({ deleted: true });
    } catch (err) {
      return handleControllerError(err);
    }
  },

  async pay(request: Request, reminderId: string) {
    try {
      const body = await parseJsonBody(request);
      const parsed = payReminderBodySchema.parse(body);
      const result = await reminderService.markAsPaid(
        reminderId,
        parsed.accountId
      );
      return jsonOk(result);
    } catch (err) {
      return handleControllerError(err);
    }
  },
};
