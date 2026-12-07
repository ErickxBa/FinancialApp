-- 0001_initial_schema.sql
-- FinancialApp core schema with strict NUMERIC(12,2) monetary precision and RLS (auth.uid() = user_id)

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Trigger helper to automatically update updated_at timestamps
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 1. Profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT 'Usuario',
  currency_code TEXT NOT NULL DEFAULT 'USD',
  monthly_income NUMERIC(12,2) NOT NULL DEFAULT 675.00 CHECK (monthly_income >= 0),
  monthly_investment_target NUMERIC(12,2) NOT NULL DEFAULT 200.00 CHECK (monthly_investment_target >= 0),
  monthly_frozen_target NUMERIC(12,2) NOT NULL DEFAULT 10.00 CHECK (monthly_frozen_target >= 0),
  theme_preference TEXT NOT NULL DEFAULT 'system' CHECK (theme_preference IN ('light', 'dark', 'system')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Accounts
CREATE TABLE public.accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  account_type TEXT NOT NULL CHECK (
    account_type IN ('CHECKING', 'CASH', 'DIGITAL_WALLET', 'FROZEN_SAVINGS', 'INVESTMENT_VAULT')
  ),
  institution TEXT NOT NULL,
  balance NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  interbank_fee NUMERIC(12,2) NOT NULL DEFAULT 0.41 CHECK (interbank_fee >= 0),
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Categories
CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  bucket_type TEXT NOT NULL CHECK (
    bucket_type IN ('INCOME', 'FIXED', 'ESSENTIAL', 'LIFESTYLE', 'INVESTMENT', 'FROZEN', 'ADJUSTMENT')
  ),
  monthly_budget NUMERIC(12,2) NOT NULL DEFAULT 0.00 CHECK (monthly_budget >= 0),
  icon TEXT NOT NULL DEFAULT 'tag',
  color TEXT NOT NULL DEFAULT '#0F766E',
  is_system BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, name)
);

-- 4. Transactions
CREATE TABLE public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE RESTRICT,
  target_account_id UUID REFERENCES public.accounts(id) ON DELETE RESTRICT,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  transaction_type TEXT NOT NULL CHECK (
    transaction_type IN (
      'EXPENSE',
      'INCOME',
      'TRANSFER',
      'ADJUSTMENT',
      'INVESTMENT',
      'LOAN_DISBURSEMENT',
      'LOAN_REPAYMENT'
    )
  ),
  amount NUMERIC(12,2) NOT NULL,
  fee_amount NUMERIC(12,2) NOT NULL DEFAULT 0.00 CHECK (fee_amount >= 0),
  description TEXT NOT NULL DEFAULT '',
  notes TEXT,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Quick Shortcuts
CREATE TABLE public.quick_shortcuts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  account_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  icon TEXT NOT NULL DEFAULT 'zap',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Investments
CREATE TABLE public.investments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  account_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  instrument_type TEXT NOT NULL CHECK (
    instrument_type IN ('FIXED_TERM', 'HIGH_YIELD_SAVINGS', 'INDEX_ETF', 'EMERGENCY_LIQUID', 'CUSTOM')
  ),
  principal_invested NUMERIC(12,2) NOT NULL DEFAULT 0.00 CHECK (principal_invested >= 0),
  annual_yield_rate NUMERIC(6,4) NOT NULL DEFAULT 0.0000 CHECK (annual_yield_rate >= 0),
  start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  maturity_date DATE,
  projected_return NUMERIC(12,2) NOT NULL DEFAULT 0.00 CHECK (projected_return >= 0),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'MATURED', 'CLOSED')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Loans
CREATE TABLE public.loans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  source_account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE RESTRICT,
  borrower_name TEXT NOT NULL,
  principal_amount NUMERIC(12,2) NOT NULL CHECK (principal_amount > 0),
  remaining_balance NUMERIC(12,2) NOT NULL CHECK (remaining_balance >= 0),
  loan_date DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date DATE,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'PARTIAL', 'PAID')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Recurring Reminders
CREATE TABLE public.recurring_reminders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  due_day INTEGER NOT NULL CHECK (due_day BETWEEN 1 AND 31),
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  account_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  last_paid_month TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_accounts_user_id ON public.accounts(user_id);
CREATE INDEX idx_categories_user_id ON public.categories(user_id);
CREATE INDEX idx_transactions_user_occurred ON public.transactions(user_id, occurred_at DESC);
CREATE INDEX idx_transactions_account_id ON public.transactions(account_id);
CREATE INDEX idx_quick_shortcuts_user_id ON public.quick_shortcuts(user_id, sort_order);
CREATE INDEX idx_investments_user_id ON public.investments(user_id);
CREATE INDEX idx_loans_user_id ON public.loans(user_id);
CREATE INDEX idx_recurring_reminders_user_id ON public.recurring_reminders(user_id);

-- Updated_at triggers
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_accounts_updated_at BEFORE UPDATE ON public.accounts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_categories_updated_at BEFORE UPDATE ON public.categories FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_transactions_updated_at BEFORE UPDATE ON public.transactions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_quick_shortcuts_updated_at BEFORE UPDATE ON public.quick_shortcuts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_investments_updated_at BEFORE UPDATE ON public.investments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_loans_updated_at BEFORE UPDATE ON public.loans FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_recurring_reminders_updated_at BEFORE UPDATE ON public.recurring_reminders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Strict Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quick_shortcuts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.investments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recurring_reminders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_owner_policy" ON public.profiles
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "accounts_owner_policy" ON public.accounts
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "categories_owner_policy" ON public.categories
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "transactions_owner_policy" ON public.transactions
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "quick_shortcuts_owner_policy" ON public.quick_shortcuts
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "investments_owner_policy" ON public.investments
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "loans_owner_policy" ON public.loans
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "recurring_reminders_owner_policy" ON public.recurring_reminders
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Automatic profile & default domain categories seed when a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, user_id, full_name)
  VALUES (NEW.id, NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', 'Usuario'))
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.categories (user_id, name, bucket_type, monthly_budget, icon, color, is_system)
  VALUES
    (NEW.id, 'Ingreso Mensual', 'INCOME', 675.00, 'wallet', '#059669', TRUE),
    (NEW.id, 'Servicios Básicos', 'FIXED', 60.00, 'zap', '#0F766E', TRUE),
    (NEW.id, 'Suscripciones Digitales', 'FIXED', 15.00, 'tv', '#0F766E', TRUE),
    (NEW.id, 'Ahorro Congelado Familiar', 'FROZEN', 10.00, 'lock', '#D97706', TRUE),
    (NEW.id, 'Inversión y Crecimiento', 'INVESTMENT', 200.00, 'trending-up', '#059669', TRUE),
    (NEW.id, 'Alimentación y Esenciales', 'ESSENTIAL', 265.00, 'utensils', '#0F766E', FALSE),
    (NEW.id, 'Estilo de Vida y Ocio', 'LIFESTYLE', 125.00, 'coffee', '#0F766E', FALSE),
    (NEW.id, 'Ajuste de conciliación', 'ADJUSTMENT', 0.00, 'sliders', '#64748B', TRUE)
  ON CONFLICT (user_id, name) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
