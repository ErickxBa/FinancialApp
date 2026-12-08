import { accountController } from "@backend/controllers/account.controller";

export const dynamic = "force-dynamic";

export async function GET() {
  return accountController.listWorkspace();
}

export async function POST(request: Request) {
  return accountController.create(request);
}
