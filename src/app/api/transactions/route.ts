import { transactionController } from "@backend/controllers/transaction.controller";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  return transactionController.logExpense(request);
}
