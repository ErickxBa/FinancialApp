import { investmentFormSchema } from "@backend/schemas/investment.schema";
import { investmentService } from "@backend/services/investment.service";
import {
  handleControllerError,
  jsonOk,
  parseJsonBody,
} from "@backend/controllers/http.utils";

export const investmentController = {
  async listPortfolio() {
    try {
      const payload = await investmentService.getPortfolioData();
      return jsonOk(payload);
    } catch (err) {
      return handleControllerError(err);
    }
  },

  async create(request: Request) {
    try {
      const body = await parseJsonBody(request);
      const input = investmentFormSchema.parse(body);
      const created = await investmentService.createInvestment(input);
      return jsonOk(created, 201);
    } catch (err) {
      return handleControllerError(err);
    }
  },

  async update(request: Request, investmentId: string) {
    try {
      const body = await parseJsonBody(request);
      const input = investmentFormSchema.parse(body);
      const updated = await investmentService.updateInvestment(
        investmentId,
        input
      );
      return jsonOk(updated);
    } catch (err) {
      return handleControllerError(err);
    }
  },

  async remove(investmentId: string) {
    try {
      await investmentService.deleteInvestment(investmentId);
      return jsonOk({ deleted: true });
    } catch (err) {
      return handleControllerError(err);
    }
  },
};
