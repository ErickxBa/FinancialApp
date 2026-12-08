import { transactionController } from "@backend/controllers/transaction.controller";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  return transactionController.deleteShortcut(id);
}
