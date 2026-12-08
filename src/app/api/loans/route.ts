import { loanController } from "@backend/controllers/loan.controller";

export const dynamic = "force-dynamic";

export async function GET() {
  return loanController.listLoans();
}

export async function POST(request: Request) {
  return loanController.create(request);
}
