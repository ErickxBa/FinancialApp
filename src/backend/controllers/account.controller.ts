import {
  accountFormSchema,
  reconcileFormSchema,
  transferFormSchema,
} from "@backend/schemas/account.schema";
import { accountService } from "@backend/services/account.service";
import {
  handleControllerError,
  jsonOk,
  parseJsonBody,
} from "@backend/controllers/http.utils";

export const accountController = {
  async listWorkspace() {
    try {
      const payload = await accountService.getWorkspaceData();
      return jsonOk(payload);
    } catch (err) {
      return handleControllerError(err);
    }
  },

  async create(request: Request) {
    try {
      const body = await parseJsonBody(request);
      const input = accountFormSchema.parse(body);
      const created = await accountService.createAccount(input);
      return jsonOk(created, 201);
    } catch (err) {
      return handleControllerError(err);
    }
  },

  async update(request: Request, accountId: string) {
    try {
      const body = await parseJsonBody(request);
      const input = accountFormSchema.parse(body);
      const updated = await accountService.updateAccount(accountId, input);
      return jsonOk(updated);
    } catch (err) {
      return handleControllerError(err);
    }
  },

  async remove(accountId: string) {
    try {
      const outcome = await accountService.removeAccount(accountId);
      return jsonOk({ outcome });
    } catch (err) {
      return handleControllerError(err);
    }
  },

  async transfer(request: Request) {
    try {
      const body = await parseJsonBody(request);
      const input = transferFormSchema.parse(body);
      const result = await accountService.transferBetweenAccounts(input);
      return jsonOk(result);
    } catch (err) {
      return handleControllerError(err);
    }
  },

  async reconcile(request: Request) {
    try {
      const body = await parseJsonBody(request);
      const input = reconcileFormSchema.parse(body);
      const result = await accountService.reconcileBalance(input);
      return jsonOk(result);
    } catch (err) {
      return handleControllerError(err);
    }
  },
};
