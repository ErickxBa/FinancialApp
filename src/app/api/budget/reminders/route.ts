import { reminderController } from "@backend/controllers/reminder.controller";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return reminderController.list(request);
}

export async function POST(request: Request) {
  return reminderController.create(request);
}
