import {
  createBankLoanSchema,
  payBankLoanInstallmentSchema,
} from "@backend/schemas/bank-loan.schema";
import { bankLoanService } from "@backend/services/bank-loan.service";
import {
  handleControllerError,
  jsonOk,
  parseJsonBody,
} from "@backend/controllers/http.utils";

export const bankLoanController = {
  async list() {
    try {
      const payload = await bankLoanService.getBankLoansData();
      return jsonOk(payload);
    } catch (err) {
      return handleControllerError(err);
    }
  },

  async create(request: Request) {
    try {
      const body = await parseJsonBody(request);
      const input = createBankLoanSchema.parse(body);
      const created = await bankLoanService.createBankLoan(input);
      return jsonOk(created, 201);
    } catch (err) {
      return handleControllerError(err);
    }
  },

  async pay(request: Request, loanId: string) {
    try {
      const body = await parseJsonBody(request);
      const input = payBankLoanInstallmentSchema.parse({
        ...(typeof body === "object" && body !== null ? body : {}),
        loanId,
      });
      const result = await bankLoanService.payInstallment(input);
      return jsonOk(result);
    } catch (err) {
      return handleControllerError(err);
    }
  },
};
