import { z } from "zod";
import {
  quickExpenseFormSchema,
  quickShortcutFormSchema,
} from "@backend/schemas/transaction.schema";
import { transactionService } from "@backend/services/transaction.service";
import {
  handleControllerError,
  jsonOk,
  parseJsonBody,
} from "@backend/controllers/http.utils";

const createShortcutPayloadSchema = quickShortcutFormSchema.extend({
  sortOrder: z.coerce.number().int().min(0).optional().default(0),
});

export const transactionController = {
  async logExpense(request: Request) {
    try {
      const body = await parseJsonBody(request);
      const input = quickExpenseFormSchema.parse(body);
      const created = await transactionService.logExpense(input);
      return jsonOk(created, 201);
    } catch (err) {
      return handleControllerError(err);
    }
  },

  async undoExpense(transactionId: string) {
    try {
      const restoredAmount = await transactionService.undoExpense(transactionId);
      return jsonOk({ reverted: true, restoredAmount });
    } catch (err) {
      return handleControllerError(err);
    }
  },

  async listShortcuts() {
    try {
      const shortcuts = await transactionService.listShortcuts();
      return jsonOk({ shortcuts });
    } catch (err) {
      return handleControllerError(err);
    }
  },

  async createShortcut(request: Request) {
    try {
      const body = await parseJsonBody(request);
      const { sortOrder, ...input } = createShortcutPayloadSchema.parse(body);
      const created = await transactionService.createShortcut(input, sortOrder);
      return jsonOk(created, 201);
    } catch (err) {
      return handleControllerError(err);
    }
  },

  async deleteShortcut(shortcutId: string) {
    try {
      await transactionService.deleteShortcut(shortcutId);
      return jsonOk({ deleted: true });
    } catch (err) {
      return handleControllerError(err);
    }
  },
};
