import { accountController } from "@backend/controllers/account.controller";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  return accountController.reconcile(request);
}
