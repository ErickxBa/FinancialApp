-- 0004_loans_rpcs.sql
-- Atomic SECURITY DEFINER RPCs for personal loan disbursement and partial repayments

CREATE OR REPLACE FUNCTION public.create_personal_loan(
  p_source_account_id UUID,
  p_borrower_name TEXT,
  p_principal_amount NUMERIC(12,2),
  p_loan_date DATE DEFAULT CURRENT_DATE,
  p_due_date DATE DEFAULT NULL,
  p_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_account public.accounts%ROWTYPE;
  v_borrower TEXT;
  v_principal NUMERIC(12,2);
  v_loan_date DATE;
  v_new_balance NUMERIC(12,2);
  v_loan_id UUID;
  v_transaction_id UUID;
  v_notes TEXT;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuario no autenticado.';
  END IF;

  v_borrower := TRIM(COALESCE(p_borrower_name, ''));
  IF LENGTH(v_borrower) < 2 THEN
    RAISE EXCEPTION 'El nombre de la persona es obligatorio.';
  END IF;

  v_principal := ROUND(p_principal_amount, 2);
  IF v_principal IS NULL OR v_principal <= 0 THEN
    RAISE EXCEPTION 'El monto prestado debe ser mayor a cero.';
  END IF;

  v_loan_date := COALESCE(p_loan_date, CURRENT_DATE);
  IF p_due_date IS NOT NULL AND p_due_date < v_loan_date THEN
    RAISE EXCEPTION 'La fecha límite debe ser igual o posterior a la fecha del préstamo.';
  END IF;

  SELECT *
    INTO v_account
    FROM public.accounts
   WHERE id = p_source_account_id
     AND user_id = v_user_id
     AND is_archived = FALSE
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Cuenta de origen no encontrada o archivada.';
  END IF;

  IF v_account.balance < v_principal THEN
    RAISE EXCEPTION 'Saldo insuficiente en la cuenta de origen para otorgar el préstamo.';
  END IF;

  v_new_balance := ROUND(v_account.balance - v_principal, 2);
  v_notes := NULLIF(TRIM(COALESCE(p_notes, '')), '');

  UPDATE public.accounts
     SET balance = v_new_balance
   WHERE id = v_account.id;

  INSERT INTO public.loans (
    user_id,
    source_account_id,
    borrower_name,
    principal_amount,
    remaining_balance,
    loan_date,
    due_date,
    status,
    notes
  )
  VALUES (
    v_user_id,
    v_account.id,
    v_borrower,
    v_principal,
    v_principal,
    v_loan_date,
    p_due_date,
    'ACTIVE',
    v_notes
  )
  RETURNING id INTO v_loan_id;

  INSERT INTO public.transactions (
    user_id,
    account_id,
    transaction_type,
    amount,
    fee_amount,
    description,
    notes
  )
  VALUES (
    v_user_id,
    v_account.id,
    'LOAN_DISBURSEMENT',
    v_principal,
    0.00,
    'Préstamo otorgado a ' || v_borrower,
    v_notes
  )
  RETURNING id INTO v_transaction_id;

  RETURN jsonb_build_object(
    'loan_id', v_loan_id,
    'transaction_id', v_transaction_id,
    'source_account_id', v_account.id,
    'source_new_balance', v_new_balance,
    'borrower_name', v_borrower,
    'principal_amount', v_principal,
    'remaining_balance', v_principal,
    'status', 'ACTIVE'
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.record_loan_repayment(
  p_loan_id UUID,
  p_target_account_id UUID,
  p_repayment_amount NUMERIC(12,2),
  p_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_loan public.loans%ROWTYPE;
  v_target_account public.accounts%ROWTYPE;
  v_repayment NUMERIC(12,2);
  v_new_remaining NUMERIC(12,2);
  v_next_status TEXT;
  v_target_new_balance NUMERIC(12,2);
  v_transaction_id UUID;
  v_notes TEXT;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuario no autenticado.';
  END IF;

  v_repayment := ROUND(p_repayment_amount, 2);
  IF v_repayment IS NULL OR v_repayment <= 0 THEN
    RAISE EXCEPTION 'El monto del abono debe ser mayor a cero.';
  END IF;

  SELECT *
    INTO v_loan
    FROM public.loans
   WHERE id = p_loan_id
     AND user_id = v_user_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Préstamo no encontrado.';
  END IF;

  IF v_loan.status = 'PAID' OR v_loan.remaining_balance <= 0 THEN
    RAISE EXCEPTION 'Este préstamo ya fue pagado en su totalidad.';
  END IF;

  IF v_repayment > v_loan.remaining_balance THEN
    RAISE EXCEPTION 'El abono no puede superar el saldo pendiente por cobrar.';
  END IF;

  SELECT *
    INTO v_target_account
    FROM public.accounts
   WHERE id = p_target_account_id
     AND user_id = v_user_id
     AND is_archived = FALSE
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Cuenta de destino no encontrada o archivada.';
  END IF;

  v_new_remaining := ROUND(v_loan.remaining_balance - v_repayment, 2);
  IF v_new_remaining = 0.00 THEN
    v_next_status := 'PAID';
  ELSE
    v_next_status := 'PARTIAL';
  END IF;

  v_target_new_balance := ROUND(v_target_account.balance + v_repayment, 2);
  v_notes := NULLIF(TRIM(COALESCE(p_notes, '')), '');

  UPDATE public.accounts
     SET balance = v_target_new_balance
   WHERE id = v_target_account.id;

  UPDATE public.loans
     SET remaining_balance = v_new_remaining,
         status = v_next_status
   WHERE id = v_loan.id;

  INSERT INTO public.transactions (
    user_id,
    account_id,
    transaction_type,
    amount,
    fee_amount,
    description,
    notes
  )
  VALUES (
    v_user_id,
    v_target_account.id,
    'LOAN_REPAYMENT',
    v_repayment,
    0.00,
    'Abono de préstamo: ' || v_loan.borrower_name,
    v_notes
  )
  RETURNING id INTO v_transaction_id;

  RETURN jsonb_build_object(
    'loan_id', v_loan.id,
    'transaction_id', v_transaction_id,
    'target_account_id', v_target_account.id,
    'target_new_balance', v_target_new_balance,
    'repayment_amount', v_repayment,
    'remaining_balance', v_new_remaining,
    'status', v_next_status
  );
END;
$$;

REVOKE ALL ON FUNCTION public.create_personal_loan(UUID, TEXT, NUMERIC, DATE, DATE, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.record_loan_repayment(UUID, UUID, NUMERIC, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_personal_loan(UUID, TEXT, NUMERIC, DATE, DATE, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_loan_repayment(UUID, UUID, NUMERIC, TEXT) TO authenticated;
