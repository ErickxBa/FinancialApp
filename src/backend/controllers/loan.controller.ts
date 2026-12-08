import {
  createLoanFormSchema,
  repayLoanFormSchema,
} from "@backend/schemas/loan.schema";
import { loanService } from "@backend/services/loan.service";
import {
  handleControllerError,
  jsonOk,
  parseJsonBody,
} from "@backend/controllers/http.utils";

export const loanController = {
  async listLoans() {
    try {
      const payload = await loanService.getLoansData();
      return jsonOk(payload);
    } catch (err) {
      return handleControllerError(err);
    }
  },

  async create(request: Request) {
    try {
      const body = await parseJsonBody(request);
      const input = createLoanFormSchema.parse(body);
      const created = await loanService.createLoan(input);
      return jsonOk(created, 201);
    } catch (err) {
      return handleControllerError(err);
    }
  },

  async repay(request: Request, loanId: string) {
    try {
      const raw = await parseJsonBody(request);
      const bodyObject =
        typeof raw === "object" && raw !== null ? raw : {};
      const input = repayLoanFormSchema.parse({
        ...bodyObject,
        loanId,
      });
      const result = await loanService.recordRepayment(input);
      return jsonOk(result);
    } catch (err) {
      return handleControllerError(err);
    }
  },
};
