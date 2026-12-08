import { healthController } from "@backend/controllers/health.controller";

export const dynamic = "force-dynamic";

export async function GET() {
  return healthController.getHealth();
}
