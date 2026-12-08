import { investmentController } from "@backend/controllers/investment.controller";

export const dynamic = "force-dynamic";

export async function GET() {
  return investmentController.listPortfolio();
}

export async function POST(request: Request) {
  return investmentController.create(request);
}
