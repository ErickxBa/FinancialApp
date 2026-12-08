-- 0002_accounts_rpcs.sql
-- Atomic SECURITY DEFINER RPCs for interbank-fee transfers and checkpoint balance reconciliation

CREATE OR REPLACE FUNCTION public.execute_account_transfer(
  p_source_account_id UUID,
  p_target_account_id UUID,
  p_amount NUMERIC(12,2),
  p_description TEXT DEFAULT '',
  p_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_source public.accounts%ROWTYPE;
  v_target public.accounts%ROWTYPE;
  v_first_id UUID;
  v_second_id UUID;
  v_amount NUMERIC(12,2);
  v_fee_amount NUMERIC(12,2);
  v_total_debit NUMERIC(12,2);
  v_source_new_balance NUMERIC(12,2);
  v_target_new_balance NUMERIC(12,2);
  v_transaction_id UUID;
  v_description TEXT;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuario no autenticado.';
  END IF;

  IF p_source_account_id IS NULL OR p_target_account_id IS NULL THEN
    RAISE EXCEPTION 'Las cuentas de origen y destino son obligatorias.';
  END IF;

  IF p_source_account_id = p_target_account_id THEN
    RAISE EXCEPTION 'La cuenta de origen y destino deben ser diferentes.';
  END IF;

  v_amount := ROUND(p_amount, 2);
  IF v_amount IS NULL OR v_amount <= 0 THEN
    RAISE EXCEPTION 'El monto a transferir debe ser mayor a cero.';
  END IF;

  -- Lock both account rows in deterministic UUID order to prevent deadlocks
  IF p_source_account_id < p_target_account_id THEN
    v_first_id := p_source_account_id;
    v_second_id := p_target_account_id;
  ELSE
    v_first_id := p_target_account_id;
    v_second_id := p_source_account_id;
  END IF;

  PERFORM 1 FROM public.accounts WHERE id = v_first_id AND user_id = v_user_id FOR UPDATE;
  PERFORM 1 FROM public.accounts WHERE id = v_second_id AND user_id = v_user_id FOR UPDATE;

  SELECT *
    INTO v_source
    FROM public.accounts
   WHERE id = p_source_account_id
     AND user_id = v_user_id
     AND is_archived = FALSE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Cuenta de origen no encontrada o archivada.';
  END IF;

  SELECT *
    INTO v_target
    FROM public.accounts
   WHERE id = p_target_account_id
     AND user_id = v_user_id
     AND is_archived = FALSE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Cuenta de destino no encontrada o archivada.';
  END IF;

  -- Apply interbank fee ($0.41 default) only when both accounts are CHECKING at different institutions
  IF v_source.account_type = 'CHECKING'
     AND v_target.account_type = 'CHECKING'
     AND LOWER(TRIM(v_source.institution)) <> LOWER(TRIM(v_target.institution)) THEN
    v_fee_amount := ROUND(COALESCE(v_source.interbank_fee, 0.41), 2);
  ELSE
    v_fee_amount := 0.00;
  END IF;

  v_total_debit := ROUND(v_amount + v_fee_amount, 2);

  IF v_source.balance < v_total_debit THEN
    RAISE EXCEPTION 'Saldo insuficiente en la cuenta de origen para cubrir el monto y la comisión.';
  END IF;

  v_source_new_balance := ROUND(v_source.balance - v_total_debit, 2);
  v_target_new_balance := ROUND(v_target.balance + v_amount, 2);

  UPDATE public.accounts
     SET balance = v_source_new_balance
   WHERE id = v_source.id;

  UPDATE public.accounts
     SET balance = v_target_new_balance
   WHERE id = v_target.id;

  v_description := COALESCE(NULLIF(TRIM(p_description), ''), 'Transferencia entre cuentas');

  INSERT INTO public.transactions (
    user_id,
    account_id,
    target_account_id,
    transaction_type,
    amount,
    fee_amount,
    description,
    notes
  )
  VALUES (
    v_user_id,
    v_source.id,
    v_target.id,
    'TRANSFER',
    v_amount,
    v_fee_amount,
    v_description,
    NULLIF(TRIM(COALESCE(p_notes, '')), '')
  )
  RETURNING id INTO v_transaction_id;

  RETURN jsonb_build_object(
    'transaction_id', v_transaction_id,
    'source_account_id', v_source.id,
    'target_account_id', v_target.id,
    'amount', v_amount,
    'fee_amount', v_fee_amount,
    'total_debited', v_total_debit,
    'source_new_balance', v_source_new_balance,
    'target_new_balance', v_target_new_balance
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.reconcile_account_balance(
  p_account_id UUID,
  p_real_balance NUMERIC(12,2),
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
  v_real_balance NUMERIC(12,2);
  v_delta NUMERIC(12,2);
  v_category_id UUID;
  v_transaction_id UUID;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuario no autenticado.';
  END IF;

  IF p_account_id IS NULL THEN
    RAISE EXCEPTION 'El identificador de cuenta es obligatorio.';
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

  v_real_balance := ROUND(p_real_balance, 2);
  IF v_real_balance IS NULL THEN
    RAISE EXCEPTION 'El saldo real es obligatorio.';
  END IF;

  v_delta := ROUND(v_real_balance - v_account.balance, 2);

  IF v_delta = 0.00 THEN
    RETURN jsonb_build_object(
      'reconciled', FALSE,
      'account_id', v_account.id,
      'previous_balance', v_account.balance,
      'new_balance', v_real_balance,
      'delta', 0.00,
      'transaction_id', NULL
    );
  END IF;

  SELECT id
    INTO v_category_id
    FROM public.categories
   WHERE user_id = v_user_id
     AND name = 'Ajuste de conciliación'
   LIMIT 1;

  IF v_category_id IS NULL THEN
    INSERT INTO public.categories (
      user_id,
      name,
      bucket_type,
      monthly_budget,
      icon,
      color,
      is_system
    )
    VALUES (
      v_user_id,
      'Ajuste de conciliación',
      'ADJUSTMENT',
      0.00,
      'sliders',
      '#64748B',
      TRUE
    )
    RETURNING id INTO v_category_id;
  END IF;

  UPDATE public.accounts
     SET balance = v_real_balance
   WHERE id = v_account.id;

  INSERT INTO public.transactions (
    user_id,
    account_id,
    category_id,
    transaction_type,
    amount,
    fee_amount,
    description,
    notes
  )
  VALUES (
    v_user_id,
    v_account.id,
    v_category_id,
    'ADJUSTMENT',
    v_delta,
    0.00,
    'Ajuste de conciliación',
    NULLIF(TRIM(COALESCE(p_notes, '')), '')
  )
  RETURNING id INTO v_transaction_id;

  RETURN jsonb_build_object(
    'reconciled', TRUE,
    'account_id', v_account.id,
    'previous_balance', v_account.balance,
    'new_balance', v_real_balance,
    'delta', v_delta,
    'transaction_id', v_transaction_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.execute_account_transfer(UUID, UUID, NUMERIC, TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.reconcile_account_balance(UUID, NUMERIC, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.execute_account_transfer(UUID, UUID, NUMERIC, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reconcile_account_balance(UUID, NUMERIC, TEXT) TO authenticated;
