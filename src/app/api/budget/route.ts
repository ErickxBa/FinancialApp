import { budgetController } from "@backend/controllers/budget.controller";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return budgetController.getDashboard(request);
}

export async function PATCH(request: Request) {
  return budgetController.updateCommitments(request);
}
