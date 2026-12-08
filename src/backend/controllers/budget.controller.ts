import { updateCommitmentsSchema } from "@backend/schemas/budget.schema";
import { budgetService } from "@backend/services/budget.service";
import {
  handleControllerError,
  jsonOk,
  parseJsonBody,
} from "@backend/controllers/http.utils";

export const budgetController = {
  async getDashboard(request: Request) {
    try {
      const url = new URL(request.url);
      const seedShortcuts = url.searchParams.get("seedShortcuts") === "1";
      const data = await budgetService.getDashboardData(seedShortcuts);
      return jsonOk(data);
    } catch (err) {
      return handleControllerError(err);
    }
  },

  async updateCommitments(request: Request) {
    try {
      const body = await parseJsonBody(request);
      const input = updateCommitmentsSchema.parse(body);
      const result = await budgetService.updateCommitments(
        input.utilitiesAmount,
        input.subscriptionsAmount
      );
      return jsonOk(result);
    } catch (err) {
      return handleControllerError(err);
    }
  },
};
