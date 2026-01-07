-- Add payment method, amount paid, change, credit sale flag, and notes to sales
ALTER TABLE public.sales 
ADD COLUMN IF NOT EXISTS payment_method text DEFAULT 'cash',
ADD COLUMN IF NOT EXISTS amount_paid numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS change_given numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS is_credit_sale boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS notes text;

-- Add dosage instructions to sale items
ALTER TABLE public.sale_items 
ADD COLUMN IF NOT EXISTS dosage_instructions text;

-- Add due_balance to customers for credit system
ALTER TABLE public.customers 
ADD COLUMN IF NOT EXISTS due_balance numeric DEFAULT 0;

-- Create cash drawer sessions table
CREATE TABLE IF NOT EXISTS public.cash_drawer_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  opening_balance numeric NOT NULL DEFAULT 0,
  closing_balance numeric,
  expected_balance numeric,
  discrepancy numeric,
  shift_date date NOT NULL DEFAULT CURRENT_DATE,
  opened_at timestamp with time zone NOT NULL DEFAULT now(),
  closed_at timestamp with time zone,
  notes text,
  status text NOT NULL DEFAULT 'open'
);

ALTER TABLE public.cash_drawer_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own sessions"
ON public.cash_drawer_sessions FOR SELECT
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can create their own sessions"
ON public.cash_drawer_sessions FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own sessions"
ON public.cash_drawer_sessions FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all sessions"
ON public.cash_drawer_sessions FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

-- Create credit transactions table for customer dues
CREATE TABLE IF NOT EXISTS public.credit_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL,
  sale_id uuid,
  amount numeric NOT NULL,
  transaction_type text NOT NULL DEFAULT 'credit',
  notes text,
  user_id uuid,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.credit_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view credit transactions"
ON public.credit_transactions FOR SELECT
USING (true);

CREATE POLICY "Authenticated users can create credit transactions"
ON public.credit_transactions FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can manage credit transactions"
ON public.credit_transactions FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

-- Create inventory forecasts table
CREATE TABLE IF NOT EXISTS public.inventory_forecasts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  medicine_id uuid NOT NULL,
  medicine_name text NOT NULL,
  current_quantity integer NOT NULL DEFAULT 0,
  avg_daily_sales numeric DEFAULT 0,
  predicted_stockout_date date,
  recommended_reorder_qty integer,
  seasonal_factor numeric DEFAULT 1,
  forecast_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.inventory_forecasts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view forecasts"
ON public.inventory_forecasts FOR SELECT
USING (true);

CREATE POLICY "Admins can manage forecasts"
ON public.inventory_forecasts FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

-- Create WhatsApp settings table
CREATE TABLE IF NOT EXISTS public.whatsapp_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  enabled boolean DEFAULT false,
  business_phone text,
  api_key text,
  webhook_url text,
  order_updates boolean DEFAULT true,
  refill_reminders boolean DEFAULT true,
  promotional_messages boolean DEFAULT false,
  welcome_message text DEFAULT 'Welcome to our pharmacy!',
  order_update_template text DEFAULT 'Your order #{order_id} status: {status}',
  refill_reminder_template text DEFAULT 'Hi {name}, your {medicine} supply is running low.',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.whatsapp_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Only admins can view WhatsApp settings"
ON public.whatsapp_settings FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Only admins can insert WhatsApp settings"
ON public.whatsapp_settings FOR INSERT
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Only admins can update WhatsApp settings"
ON public.whatsapp_settings FOR UPDATE
USING (public.has_role(auth.uid(), 'admin'));

-- Update process_sale function to include new fields
CREATE OR REPLACE FUNCTION public.process_sale(
  p_user_id UUID,
  p_items JSONB,
  p_total_amount NUMERIC,
  p_payment_method TEXT DEFAULT 'cash',
  p_amount_paid NUMERIC DEFAULT NULL,
  p_is_credit_sale BOOLEAN DEFAULT false,
  p_customer_id UUID DEFAULT NULL,
  p_notes TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  v_sale_id UUID;
  v_item JSONB;
  v_current_qty INTEGER;
  v_medicine_id UUID;
  v_item_quantity INTEGER;
  v_change_given NUMERIC;
BEGIN
  -- Calculate change
  v_change_given := COALESCE(p_amount_paid, p_total_amount) - p_total_amount;
  IF v_change_given < 0 THEN v_change_given := 0; END IF;

  -- Create sale record
  INSERT INTO public.sales (user_id, total_amount, payment_method, amount_paid, change_given, is_credit_sale, customer_id, notes)
  VALUES (p_user_id, p_total_amount, p_payment_method, COALESCE(p_amount_paid, p_total_amount), v_change_given, p_is_credit_sale, p_customer_id, p_notes)
  RETURNING id INTO v_sale_id;

  -- Process each item with row locking
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_medicine_id := (v_item->>'medicine_id')::UUID;
    v_item_quantity := (v_item->>'quantity')::INTEGER;

    -- Lock row and check quantity atomically
    SELECT quantity INTO v_current_qty
    FROM public.medicines
    WHERE id = v_medicine_id
    FOR UPDATE;

    IF v_current_qty IS NULL THEN
      RAISE EXCEPTION 'Medicine not found: %', v_item->>'medicine_name';
    END IF;

    IF v_current_qty < v_item_quantity THEN
      RAISE EXCEPTION 'Insufficient stock for %: requested %, available %', 
        v_item->>'medicine_name', v_item_quantity, v_current_qty;
    END IF;

    -- Atomic decrement
    UPDATE public.medicines
    SET quantity = quantity - v_item_quantity,
        updated_at = now()
    WHERE id = v_medicine_id;

    -- Insert sale item with dosage
    INSERT INTO public.sale_items (
      sale_id, medicine_id, medicine_name, quantity, unit_price, subtotal, dosage_instructions
    ) VALUES (
      v_sale_id,
      v_medicine_id,
      (v_item->>'medicine_name')::TEXT,
      v_item_quantity,
      (v_item->>'unit_price')::NUMERIC,
      (v_item->>'subtotal')::NUMERIC,
      (v_item->>'dosage_instructions')::TEXT
    );
  END LOOP;

  -- If credit sale, update customer due balance and log transaction
  IF p_is_credit_sale AND p_customer_id IS NOT NULL THEN
    UPDATE public.customers
    SET due_balance = COALESCE(due_balance, 0) + p_total_amount
    WHERE id = p_customer_id;

    INSERT INTO public.credit_transactions (customer_id, sale_id, amount, transaction_type, user_id, notes)
    VALUES (p_customer_id, v_sale_id, p_total_amount, 'credit', p_user_id, 'Credit sale');
  END IF;

  RETURN v_sale_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;