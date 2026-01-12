-- Fix 1: Update process_sale function to validate prices server-side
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
  v_current_price NUMERIC;
  v_medicine_id UUID;
  v_item_quantity INTEGER;
  v_change_given NUMERIC;
  v_calculated_total NUMERIC := 0;
BEGIN
  -- Validate total amount is positive
  IF p_total_amount <= 0 THEN
    RAISE EXCEPTION 'Invalid total amount';
  END IF;

  v_change_given := COALESCE(p_amount_paid, p_total_amount) - p_total_amount;
  IF v_change_given < 0 THEN v_change_given := 0; END IF;

  -- Create sale record
  INSERT INTO public.sales (user_id, total_amount, payment_method, amount_paid, change_given, is_credit_sale, customer_id, notes)
  VALUES (p_user_id, p_total_amount, p_payment_method, COALESCE(p_amount_paid, p_total_amount), v_change_given, p_is_credit_sale, p_customer_id, p_notes)
  RETURNING id INTO v_sale_id;

  -- Process each item with row locking and price validation
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_medicine_id := (v_item->>'medicine_id')::UUID;
    v_item_quantity := (v_item->>'quantity')::INTEGER;

    -- Validate quantity is positive and reasonable
    IF v_item_quantity IS NULL OR v_item_quantity <= 0 OR v_item_quantity > 9999 THEN
      RAISE EXCEPTION 'Invalid quantity for %', v_item->>'medicine_name';
    END IF;

    -- Lock row and fetch current data including price
    SELECT quantity, selling_price INTO v_current_qty, v_current_price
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

    -- Insert sale item using VALIDATED price from database, not client price
    INSERT INTO public.sale_items (
      sale_id, medicine_id, medicine_name, quantity, unit_price, subtotal, dosage_instructions
    ) VALUES (
      v_sale_id,
      v_medicine_id,
      (v_item->>'medicine_name')::TEXT,
      v_item_quantity,
      v_current_price,  -- Use DB price, not client price
      v_item_quantity * v_current_price,  -- Recalculate subtotal server-side
      (v_item->>'dosage_instructions')::TEXT
    );

    -- Track calculated total for validation
    v_calculated_total := v_calculated_total + (v_item_quantity * v_current_price);
  END LOOP;

  -- If credit sale, update customer due balance and log transaction
  IF p_is_credit_sale AND p_customer_id IS NOT NULL THEN
    UPDATE public.customers
    SET due_balance = COALESCE(due_balance, 0) + v_calculated_total
    WHERE id = p_customer_id;

    INSERT INTO public.credit_transactions (customer_id, sale_id, amount, transaction_type, user_id, notes)
    VALUES (p_customer_id, v_sale_id, v_calculated_total, 'credit', p_user_id, 'Credit sale');
  END IF;

  -- Update the sale with the server-calculated total
  UPDATE public.sales SET total_amount = v_calculated_total WHERE id = v_sale_id;

  RETURN v_sale_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Fix 2: Restrict return_items INSERT policy
DROP POLICY IF EXISTS "Authenticated users can create return items" ON public.return_items;

CREATE POLICY "Users can create items for their returns"
ON public.return_items FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.customer_returns
    WHERE customer_returns.id = return_items.return_id
    AND customer_returns.user_id = auth.uid()
  ) OR has_role(auth.uid(), 'admin'::app_role)
);

-- Fix 3: Restrict purchase_return_items INSERT policy
DROP POLICY IF EXISTS "Authenticated users can create purchase return items" ON public.purchase_return_items;

CREATE POLICY "Users can create items for their purchase returns"
ON public.purchase_return_items FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.purchase_returns
    WHERE purchase_returns.id = purchase_return_items.return_id
    AND purchase_returns.user_id = auth.uid()
  ) OR has_role(auth.uid(), 'admin'::app_role)
);