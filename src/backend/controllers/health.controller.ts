import { healthService } from "@backend/services/health.service";
import { jsonOk } from "@backend/controllers/http.utils";

export const healthController = {
  async getHealth() {
    const status = await healthService.checkStatus();
    return jsonOk(status, 200);
  },
};
