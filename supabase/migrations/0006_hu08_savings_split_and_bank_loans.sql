-- HU-08: Split Flexible Savings vs. Capital Investments + Bank Loans Payable (Amortization & DTI)

-- 1. Extend accounts.account_type to include FLEXIBLE_SAVINGS
ALTER TABLE public.accounts
  DROP CONSTRAINT IF EXISTS accounts_account_type_check;

ALTER TABLE public.accounts
  ADD CONSTRAINT accounts_account_type_check
  CHECK (
    account_type IN (
      'CHECKING',
      'CASH',
      'DIGITAL_WALLET',
      'FLEXIBLE_SAVINGS',
      'FROZEN_SAVINGS',
      'INVESTMENT_VAULT'
    )
  );

-- 2. Extend investments with project ROI & credit-building collateral fields
ALTER TABLE public.investments
  ADD COLUMN IF NOT EXISTS investment_category TEXT NOT NULL DEFAULT 'FIXED_TERM_DEPOSIT'
    CHECK (investment_category IN ('FIXED_TERM_DEPOSIT', 'PROJECT_INVESTMENT', 'CREDIT_COLLATERAL')),
  ADD COLUMN IF NOT EXISTS profit_earned NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS credit_limit_granted NUMERIC(12,2),
  ADD COLUMN IF NOT EXISTS is_collateral_locked BOOLEAN NOT NULL DEFAULT FALSE;

-- 3. Bank Loans Payable table
CREATE TABLE IF NOT EXISTS public.bank_loans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  bank_name TEXT NOT NULL,
  purpose TEXT NOT NULL DEFAULT '',
  principal_amount NUMERIC(12,2) NOT NULL CHECK (principal_amount > 0),
  annual_interest_rate NUMERIC(6,4) NOT NULL CHECK (annual_interest_rate >= 0),
  term_months INTEGER NOT NULL CHECK (term_months > 0),
  amortization_system TEXT NOT NULL CHECK (amortization_system IN ('FRENCH', 'GERMAN')),
  monthly_installment NUMERIC(12,2) NOT NULL CHECK (monthly_installment >= 0),
  remaining_principal NUMERIC(12,2) NOT NULL CHECK (remaining_principal >= 0),
  installments_paid INTEGER NOT NULL DEFAULT 0 CHECK (installments_paid >= 0),
  next_due_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'PAID_OFF')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bank_loans_user_status
  ON public.bank_loans(user_id, status, next_due_date);

ALTER TABLE public.bank_loans ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "bank_loans_user_policy" ON public.bank_loans;
CREATE POLICY "bank_loans_user_policy"
  ON public.bank_loans
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP TRIGGER IF EXISTS trg_bank_loans_updated_at ON public.bank_loans;
CREATE TRIGGER trg_bank_loans_updated_at
  BEFORE UPDATE ON public.bank_loans
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 4. Bank Loan Installments ledger table
CREATE TABLE IF NOT EXISTS public.bank_loan_installments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_id UUID NOT NULL REFERENCES public.bank_loans(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  installment_number INTEGER NOT NULL CHECK (installment_number > 0),
  total_paid NUMERIC(12,2) NOT NULL CHECK (total_paid > 0),
  principal_paid NUMERIC(12,2) NOT NULL CHECK (principal_paid >= 0),
  interest_paid NUMERIC(12,2) NOT NULL CHECK (interest_paid >= 0),
  paid_from_account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE RESTRICT,
  paid_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bank_loan_installments_loan
  ON public.bank_loan_installments(loan_id, installment_number);

ALTER TABLE public.bank_loan_installments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "bank_loan_installments_user_policy" ON public.bank_loan_installments;
CREATE POLICY "bank_loan_installments_user_policy"
  ON public.bank_loan_installments
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 5. Atomic SECURITY DEFINER RPC: pay_bank_loan_installment
CREATE OR REPLACE FUNCTION public.pay_bank_loan_installment(
  p_loan_id UUID,
  p_account_id UUID,
  p_total_amount NUMERIC(12,2),
  p_principal_amount NUMERIC(12,2),
  p_interest_amount NUMERIC(12,2)
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_loan RECORD;
  v_account RECORD;
  v_category_id UUID;
  v_next_installment INTEGER;
  v_new_remaining NUMERIC(12,2);
  v_new_status TEXT;
  v_next_due DATE;
  v_tx_id UUID;
  v_installment_id UUID;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'No autenticado.';
  END IF;

  IF p_total_amount <= 0 OR p_principal_amount < 0 OR p_interest_amount < 0 THEN
    RAISE EXCEPTION 'Los montos de la cuota deben ser válidos.';
  END IF;

  SELECT * INTO v_loan
  FROM public.bank_loans
  WHERE id = p_loan_id AND user_id = v_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Crédito bancario no encontrado.';
  END IF;

  IF v_loan.status = 'PAID_OFF' OR v_loan.remaining_principal <= 0 THEN
    RAISE EXCEPTION 'Este crédito bancario ya está pagado en su totalidad.';
  END IF;

  SELECT * INTO v_account
  FROM public.accounts
  WHERE id = p_account_id AND user_id = v_user_id AND is_archived = FALSE
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Cuenta de pago no encontrada o archivada.';
  END IF;

  IF v_account.balance < p_total_amount THEN
    RAISE EXCEPTION 'Saldo insuficiente en la cuenta seleccionada para pagar la cuota.';
  END IF;

  SELECT id INTO v_category_id
  FROM public.categories
  WHERE user_id = v_user_id
    AND (name = 'Créditos Bancarios' OR bucket_type = 'FIXED')
  ORDER BY (name = 'Créditos Bancarios') DESC, created_at ASC
  LIMIT 1;

  UPDATE public.accounts
  SET balance = ROUND((balance - p_total_amount)::NUMERIC, 2)
  WHERE id = v_account.id;

  INSERT INTO public.transactions (
    user_id,
    account_id,
    category_id,
    transaction_type,
    amount,
    fee_amount,
    description,
    notes,
    occurred_at
  )
  VALUES (
    v_user_id,
    v_account.id,
    v_category_id,
    'EXPENSE',
    ROUND(p_total_amount::NUMERIC, 2),
    0.00,
    'Créditos Bancarios: ' || v_loan.bank_name,
    'Cuota #' || (v_loan.installments_paid + 1),
    NOW()
  )
  RETURNING id INTO v_tx_id;

  v_next_installment := v_loan.installments_paid + 1;
  v_new_remaining := GREATEST(
    ROUND((v_loan.remaining_principal - p_principal_amount)::NUMERIC, 2),
    0.00
  );
  v_new_status := CASE WHEN v_new_remaining <= 0 THEN 'PAID_OFF' ELSE 'ACTIVE' END;
  v_next_due := (v_loan.next_due_date + INTERVAL '1 month')::DATE;

  INSERT INTO public.bank_loan_installments (
    loan_id,
    user_id,
    installment_number,
    total_paid,
    principal_paid,
    interest_paid,
    paid_from_account_id
  )
  VALUES (
    v_loan.id,
    v_user_id,
    v_next_installment,
    ROUND(p_total_amount::NUMERIC, 2),
    ROUND(p_principal_amount::NUMERIC, 2),
    ROUND(p_interest_amount::NUMERIC, 2),
    v_account.id
  )
  RETURNING id INTO v_installment_id;

  UPDATE public.bank_loans
  SET
    remaining_principal = v_new_remaining,
    installments_paid = v_next_installment,
    next_due_date = v_next_due,
    status = v_new_status
  WHERE id = v_loan.id;

  RETURN jsonb_build_object(
    'loanId', v_loan.id,
    'installmentId', v_installment_id,
    'transactionId', v_tx_id,
    'remainingPrincipal', v_new_remaining,
    'installmentsPaid', v_next_installment,
    'status', v_new_status,
    'nextDueDate', v_next_due
  );
END;
$$;
