import { bankLoanController } from "@backend/controllers/bank-loan.controller";

export const dynamic = "force-dynamic";

export async function GET() {
  return bankLoanController.list();
}

export async function POST(request: Request) {
  return bankLoanController.create(request);
}
