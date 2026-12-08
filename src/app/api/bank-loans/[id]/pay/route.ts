import { bankLoanController } from "@backend/controllers/bank-loan.controller";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  const { id } = await context.params;
  return bankLoanController.pay(request, id);
}
