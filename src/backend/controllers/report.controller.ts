import { reportService } from "@backend/services/report.service";
import {
  handleControllerError,
  jsonOk,
} from "@backend/controllers/http.utils";

export const reportController = {
  async getMonthlyReport(request: Request) {
    try {
      const url = new URL(request.url);
      const monthKey = url.searchParams.get("month") ?? undefined;
      const dataset = await reportService.getMonthlyDataset(monthKey);
      return jsonOk(dataset);
    } catch (err) {
      return handleControllerError(err);
    }
  },
};
