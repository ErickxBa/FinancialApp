import { accountRepository } from "@backend/repositories/account.repository";
import type {
  Account,
  AccountActivityItem,
  AccountFormInput,
  ReconcileFormInput,
  ReconciliationExecutionResult,
  TransferExecutionResult,
  TransferFormInput,
} from "@shared/types";

export const accountService = {
  async getWorkspaceData(): Promise<{
    accounts: Account[];
    recentActivity: AccountActivityItem[];
  }> {
    const [accounts, recentActivity] = await Promise.all([
      accountRepository.listActive(),
      accountRepository.listRecentActivity(),
    ]);
    return { accounts, recentActivity };
  },

  async createAccount(input: AccountFormInput): Promise<Account> {
    return accountRepository.create(input);
  },

  async updateAccount(
    accountId: string,
    input: AccountFormInput
  ): Promise<Account> {
    return accountRepository.update(accountId, input);
  },

  async removeAccount(accountId: string): Promise<"deleted" | "archived"> {
    return accountRepository.deleteOrArchive(accountId);
  },

  async transferBetweenAccounts(
    input: TransferFormInput
  ): Promise<TransferExecutionResult> {
    return accountRepository.executeTransferRpc(input);
  },

  async reconcileBalance(
    input: ReconcileFormInput
  ): Promise<ReconciliationExecutionResult> {
    return accountRepository.reconcileBalanceRpc(input);
  },
};
