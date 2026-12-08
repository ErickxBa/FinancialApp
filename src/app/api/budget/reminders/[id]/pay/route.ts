import { reminderController } from "@backend/controllers/reminder.controller";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  const { id } = await context.params;
  return reminderController.pay(request, id);
}
