-- 0003_budget_transactions_rpcs.sql
-- Atomic SECURITY DEFINER RPCs for fast expense logging and 5-second undo reversion

CREATE OR REPLACE FUNCTION public.log_quick_expense(
  p_account_id UUID,
  p_category_id UUID,
  p_amount NUMERIC(12,2),
  p_description TEXT DEFAULT '',
  p_notes TEXT DEFAULT NULL,
  p_occurred_at TIMESTAMPTZ DEFAULT NOW()
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_account public.accounts%ROWTYPE;
  v_category_id UUID;
  v_amount NUMERIC(12,2);
  v_new_balance NUMERIC(12,2);
  v_transaction_id UUID;
  v_description TEXT;
  v_occurred_at TIMESTAMPTZ;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuario no autenticado.';
  END IF;

  IF p_account_id IS NULL THEN
    RAISE EXCEPTION 'La cuenta es obligatoria.';
  END IF;

  v_amount := ROUND(p_amount, 2);
  IF v_amount IS NULL OR v_amount <= 0 THEN
    RAISE EXCEPTION 'El monto del gasto debe ser mayor a cero.';
  END IF;

  SELECT *
    INTO v_account
    FROM public.accounts
   WHERE id = p_account_id
     AND user_id = v_user_id
     AND is_archived = FALSE
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Cuenta no encontrada o archivada.';
  END IF;

  IF v_account.balance < v_amount THEN
    RAISE EXCEPTION 'Saldo insuficiente en la cuenta seleccionada.';
  END IF;

  IF p_category_id IS NOT NULL THEN
    SELECT id
      INTO v_category_id
      FROM public.categories
     WHERE id = p_category_id
       AND user_id = v_user_id;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Categoría no encontrada.';
    END IF;
  END IF;

  v_new_balance := ROUND(v_account.balance - v_amount, 2);
  v_occurred_at := COALESCE(p_occurred_at, NOW());
  v_description := COALESCE(NULLIF(TRIM(p_description), ''), 'Gasto rápido');

  UPDATE public.accounts
     SET balance = v_new_balance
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
    v_amount,
    0.00,
    v_description,
    NULLIF(TRIM(COALESCE(p_notes, '')), ''),
    v_occurred_at
  )
  RETURNING id INTO v_transaction_id;

  RETURN jsonb_build_object(
    'transaction_id', v_transaction_id,
    'account_id', v_account.id,
    'category_id', v_category_id,
    'amount', v_amount,
    'new_balance', v_new_balance,
    'description', v_description,
    'notes', NULLIF(TRIM(COALESCE(p_notes, '')), ''),
    'occurred_at', v_occurred_at
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.undo_expense_transaction(
  p_transaction_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_tx public.transactions%ROWTYPE;
  v_account public.accounts%ROWTYPE;
  v_restored_balance NUMERIC(12,2);
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuario no autenticado.';
  END IF;

  IF p_transaction_id IS NULL THEN
    RAISE EXCEPTION 'El identificador de la transacción es obligatorio.';
  END IF;

  SELECT *
    INTO v_tx
    FROM public.transactions
   WHERE id = p_transaction_id
     AND user_id = v_user_id
     AND transaction_type = 'EXPENSE'
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Transacción de gasto no encontrada.';
  END IF;

  SELECT *
    INTO v_account
    FROM public.accounts
   WHERE id = v_tx.account_id
     AND user_id = v_user_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Cuenta asociada no encontrada.';
  END IF;

  v_restored_balance := ROUND(v_account.balance + v_tx.amount, 2);

  UPDATE public.accounts
     SET balance = v_restored_balance
   WHERE id = v_account.id;

  DELETE FROM public.transactions
   WHERE id = v_tx.id
     AND user_id = v_user_id;

  RETURN jsonb_build_object(
    'reverted', TRUE,
    'transaction_id', v_tx.id,
    'account_id', v_account.id,
    'restored_amount', v_tx.amount,
    'new_balance', v_restored_balance
  );
END;
$$;

REVOKE ALL ON FUNCTION public.log_quick_expense(UUID, UUID, NUMERIC, TEXT, TEXT, TIMESTAMPTZ) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.undo_expense_transaction(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.log_quick_expense(UUID, UUID, NUMERIC, TEXT, TEXT, TIMESTAMPTZ) TO authenticated;
GRANT EXECUTE ON FUNCTION public.undo_expense_transaction(UUID) TO authenticated;
