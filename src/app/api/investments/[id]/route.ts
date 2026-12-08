import { investmentController } from "@backend/controllers/investment.controller";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;
  return investmentController.update(request, id);
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  return investmentController.remove(id);
}
