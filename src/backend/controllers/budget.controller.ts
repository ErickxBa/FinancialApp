import { budgetService } from "@backend/services/budget.service";
import {
  handleControllerError,
  jsonOk,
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
};
