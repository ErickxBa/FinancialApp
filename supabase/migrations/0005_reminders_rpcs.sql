-- 0005_reminders_rpcs.sql
-- Adds next_due_date to recurring_reminders and atomic SECURITY DEFINER RPC for 1-click reminder payment

ALTER TABLE public.recurring_reminders
  ADD COLUMN IF NOT EXISTS next_due_date DATE;

UPDATE public.recurring_reminders
   SET next_due_date = MAKE_DATE(
     EXTRACT(YEAR FROM CURRENT_DATE)::INT,
     EXTRACT(MONTH FROM CURRENT_DATE)::INT,
     LEAST(
       due_day,
       EXTRACT(DAY FROM (DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month - 1 day'))::INT
     )
   )
 WHERE next_due_date IS NULL;

ALTER TABLE public.recurring_reminders
  ALTER COLUMN next_due_date SET DEFAULT CURRENT_DATE,
  ALTER COLUMN next_due_date SET NOT NULL;

CREATE OR REPLACE FUNCTION public.pay_recurring_reminder(
  p_reminder_id UUID,
  p_account_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_reminder public.recurring_reminders%ROWTYPE;
  v_target_account_id UUID;
  v_account public.accounts%ROWTYPE;
  v_new_balance NUMERIC(12,2);
  v_next_month_start DATE;
  v_next_month_last_day INT;
  v_next_due_date DATE;
  v_paid_month TEXT;
  v_transaction_id UUID;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuario no autenticado.';
  END IF;

  SELECT *
    INTO v_reminder
    FROM public.recurring_reminders
   WHERE id = p_reminder_id
     AND user_id = v_user_id
     AND is_active = TRUE
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Recordatorio no encontrado o inactivo.';
  END IF;

  v_target_account_id := COALESCE(p_account_id, v_reminder.account_id);
  IF v_target_account_id IS NULL THEN
    SELECT id
      INTO v_target_account_id
      FROM public.accounts
     WHERE user_id = v_user_id
       AND is_archived = FALSE
     ORDER BY created_at ASC
     LIMIT 1;
  END IF;

  IF v_target_account_id IS NULL THEN
    RAISE EXCEPTION 'No hay una cuenta disponible para registrar el pago.';
  END IF;

  SELECT *
    INTO v_account
    FROM public.accounts
   WHERE id = v_target_account_id
     AND user_id = v_user_id
     AND is_archived = FALSE
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Cuenta de pago no encontrada o archivada.';
  END IF;

  IF v_account.balance < v_reminder.amount THEN
    RAISE EXCEPTION 'Saldo insuficiente en la cuenta seleccionada para pagar este compromiso.';
  END IF;

  v_new_balance := ROUND(v_account.balance - v_reminder.amount, 2);

  -- Advance next_due_date by 1 month, clamping due_day to the target month's length
  v_next_month_start := (DATE_TRUNC('month', v_reminder.next_due_date) + INTERVAL '1 month')::DATE;
  v_next_month_last_day := EXTRACT(DAY FROM (v_next_month_start + INTERVAL '1 month - 1 day'))::INT;
  v_next_due_date := MAKE_DATE(
    EXTRACT(YEAR FROM v_next_month_start)::INT,
    EXTRACT(MONTH FROM v_next_month_start)::INT,
    LEAST(v_reminder.due_day, v_next_month_last_day)
  );
  v_paid_month := TO_CHAR(v_reminder.next_due_date, 'YYYY-MM');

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
    notes
  )
  VALUES (
    v_user_id,
    v_account.id,
    v_reminder.category_id,
    'EXPENSE',
    v_reminder.amount,
    0.00,
    v_reminder.title,
    v_reminder.notes
  )
  RETURNING id INTO v_transaction_id;

  UPDATE public.recurring_reminders
     SET next_due_date = v_next_due_date,
         last_paid_month = v_paid_month
   WHERE id = v_reminder.id;

  RETURN jsonb_build_object(
    'reminder_id', v_reminder.id,
    'transaction_id', v_transaction_id,
    'account_id', v_account.id,
    'new_balance', v_new_balance,
    'next_due_date', v_next_due_date,
    'last_paid_month', v_paid_month,
    'amount', v_reminder.amount
  );
END;
$$;

REVOKE ALL ON FUNCTION public.pay_recurring_reminder(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.pay_recurring_reminder(UUID, UUID) TO authenticated;
