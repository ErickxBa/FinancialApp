import { calculateProjectedReturn } from "@backend/domain/investment.engine";
import { investmentRowSchema } from "@backend/schemas/investment.schema";
import { requireAuthenticatedServerClient } from "@backend/repositories/supabase.server";
import type { InvestmentFormInput, InvestmentInstrument } from "@shared/types";
import { roundCurrency } from "@shared/utils/math";

function mapInvestmentRow(raw: unknown): InvestmentInstrument {
  const row = investmentRowSchema.parse(raw);
  return {
    id: row.id,
    userId: row.user_id,
    accountId: row.account_id,
    name: row.name,
    instrumentType: row.instrument_type,
    principalInvested: roundCurrency(row.principal_invested),
    annualYieldRate: Number(row.annual_yield_rate.toFixed(4)),
    startDate: row.start_date,
    maturityDate: row.maturity_date,
    projectedReturn: roundCurrency(row.projected_return),
    status: row.status,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const investmentRepository = {
  async list(): Promise<InvestmentInstrument[]> {
    const { supabase } = await requireAuthenticatedServerClient();
    const { data, error } = await supabase
      .from("investments")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      throw new Error("No se pudieron cargar los instrumentos de inversión.");
    }

    return (data ?? []).map(mapInvestmentRow);
  },

  async create(input: InvestmentFormInput): Promise<InvestmentInstrument> {
    const { supabase, userId } = await requireAuthenticatedServerClient();
    const projectedReturn = calculateProjectedReturn(
      input.principalInvested,
      input.annualYieldRate,
      input.startDate,
      input.maturityDate ?? null
    );

    const { data, error } = await supabase
      .from("investments")
      .insert({
        user_id: userId,
        account_id: input.accountId ? input.accountId : null,
        name: input.name,
        instrument_type: input.instrumentType,
        principal_invested: roundCurrency(input.principalInvested),
        annual_yield_rate: Number(input.annualYieldRate.toFixed(4)),
        start_date: input.startDate,
        maturity_date: input.maturityDate ?? null,
        projected_return: projectedReturn,
        status: input.status,
        notes: input.notes ? input.notes : null,
      })
      .select("*")
      .single();

    if (error || !data) {
      throw new Error("No se pudo crear el instrumento de inversión.");
    }

    return mapInvestmentRow(data);
  },

  async update(
    investmentId: string,
    input: InvestmentFormInput
  ): Promise<InvestmentInstrument> {
    const { supabase } = await requireAuthenticatedServerClient();
    const projectedReturn = calculateProjectedReturn(
      input.principalInvested,
      input.annualYieldRate,
      input.startDate,
      input.maturityDate ?? null
    );

    const { data, error } = await supabase
      .from("investments")
      .update({
        account_id: input.accountId ? input.accountId : null,
        name: input.name,
        instrument_type: input.instrumentType,
        principal_invested: roundCurrency(input.principalInvested),
        annual_yield_rate: Number(input.annualYieldRate.toFixed(4)),
        start_date: input.startDate,
        maturity_date: input.maturityDate ?? null,
        projected_return: projectedReturn,
        status: input.status,
        notes: input.notes ? input.notes : null,
      })
      .eq("id", investmentId)
      .select("*")
      .single();

    if (error || !data) {
      throw new Error("No se pudo actualizar el instrumento de inversión.");
    }

    return mapInvestmentRow(data);
  },

  async remove(investmentId: string): Promise<void> {
    const { supabase } = await requireAuthenticatedServerClient();
    const { error } = await supabase
      .from("investments")
      .delete()
      .eq("id", investmentId);

    if (error) {
      throw new Error("No se pudo eliminar el instrumento de inversión.");
    }
  },
};
